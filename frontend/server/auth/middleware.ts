import { timingSafeEqual } from "node:crypto";
import { enhance, MiddlewareOrder } from "@universal-middleware/core";
import type { Context, Handler, MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { proxy } from "hono/proxy";
import type { AppEnv } from "../env";
import { logger } from "../logging";
import type { AuthConfig } from "./config";
import type { OidcClient } from "./oidc";
import type { Session, SessionStore, SessionUser } from "./session";

export const SESSION_COOKIE = "sjodur_session";

/** Request logger when the logging middleware ran, the global logger otherwise (tests, tools). */
export function logOf(c: Context<AppEnv>) {
  return c.var.log ?? logger;
}

/** Hono environment of the auth handlers – the shared app environment (see server/env.ts). */
export type AuthEnv = AppEnv;

/** Access tokens are refreshed when they expire within this window. */
export const REFRESH_LEEWAY_MS = 30_000;

/** Attributes shared by all cookies of this server. Lax, so that the redirect from Keycloak still carries them. */
export function cookieOptions(config: AuthConfig) {
  return {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: "Lax" as const,
    path: "/",
  };
}

/** Hands the session id to the browser. Called once at login; activity does not extend the cookie. */
export function setSessionCookie(c: Context, config: AuthConfig, sessionId: string): void {
  setCookie(c, SESSION_COOKIE, sessionId, { ...cookieOptions(config), maxAge: config.sessionTtlSeconds });
}

/** Removes the session cookie, with the same attributes it was set with; browsers ignore the deletion otherwise. */
export function clearSessionCookie(c: Context, config: AuthConfig): void {
  deleteCookie(c, SESSION_COOKIE, cookieOptions(config));
}

/** Loads the session referenced by the cookie (if any) into c.var.session. */
export function sessionMiddleware(store: SessionStore, config: AuthConfig): MiddlewareHandler<AuthEnv> {
  return async (c, next) => {
    const id = getCookie(c, SESSION_COOKIE);
    const session = id ? await store.get(id) : null;
    if (id && !session) clearSessionCookie(c, config);
    c.set("session", session);
    await next();
  };
}

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
export const CSRF_HEADER = "x-csrf-token";
export const CSRF_FORM_FIELD = "_csrf";

/**
 * First CSRF layer: state-changing requests must come from our own origin. Modern
 * browsers send Sec-Fetch-Site; older ones are checked against the Origin header.
 * Requests without any browser metadata come from non-browser clients, which
 * cannot carry our cookie (the token check below still applies to them).
 */
export function isSameOriginRequest(headers: Headers, publicUrl: string): boolean {
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite === "same-origin" || fetchSite === "none";
  const origin = headers.get("origin");
  if (origin) return origin === publicUrl;
  return true;
}

/** Compares two tokens in constant time, so that the duration reveals nothing about the expected one. */
export function tokensMatch(expected: string, actual: string | undefined | null): boolean {
  if (!actual) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(actual);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function csrfTokenFrom(c: Context<AuthEnv>, allowFormField: boolean): Promise<string | undefined> {
  const header = c.req.header(CSRF_HEADER);
  if (header) return header;
  if (!allowFormField) return undefined;
  const contentType = c.req.header("content-type") ?? "";
  if (!contentType.startsWith("application/x-www-form-urlencoded") && !contentType.startsWith("multipart/form-data")) {
    return undefined;
  }
  const body = await c.req.parseBody();
  const value = body[CSRF_FORM_FIELD];
  return typeof value === "string" ? value : undefined;
}

/**
 * CSRF protection for cookie-authenticated, state-changing requests – identical in
 * development and production. Two independent checks, both must pass:
 *   1. same-origin (Sec-Fetch-Site / Origin),
 *   2. the session's synchronizer token in the X-CSRF-Token header
 *      (or the _csrf form field where allowFormField is set, e.g. the logout form).
 * Safe methods and requests without a session pass through untouched.
 */
export function csrfProtection(
  config: AuthConfig,
  options: { allowFormField?: boolean } = {},
): MiddlewareHandler<AuthEnv> {
  return async (c, next) => {
    const session = c.var.session;
    if (!session || SAFE_METHODS.has(c.req.method)) return next();
    if (!isSameOriginRequest(c.req.raw.headers, config.publicUrl)) {
      return c.json({ error: "cross_site_request_rejected" }, 403);
    }
    if (!tokensMatch(session.csrfToken, await csrfTokenFrom(c, options.allowFormField ?? false))) {
      return c.json({ error: "csrf_token_missing_or_invalid" }, 403);
    }
    await next();
  };
}

/** True if the access token has expired or will expire within REFRESH_LEEWAY_MS. */
export function needsRefresh(session: Session, now = Date.now()): boolean {
  return session.expiresAt - REFRESH_LEEWAY_MS <= now;
}

const REFRESH_LOCK_TTL_MS = 10_000;
const REFRESH_LOCK_RETRY_MS = 150;
const REFRESH_LOCK_ATTEMPTS = 40;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Returns a session with a valid access token, refreshing it first if necessary.
 *
 * Refresh tokens rotate, so exactly one refresh may happen per session – even when several
 * instances of this server share the store. Two layers guarantee that:
 *   1. in-process single-flight: concurrent requests on this instance share one refresh,
 *   2. a store-level lock (Redis SET NX): other instances wait and then re-read the session
 *      that the lock holder wrote, instead of refreshing a second time.
 * Returns null if the session could not be refreshed – the caller then treats the user as
 * signed out.
 */
export function createTokenRefresher(store: SessionStore, oidc: OidcClient, config: AuthConfig) {
  const inFlight = new Map<string, Promise<Session | null>>();

  async function refreshWithLock(session: Session): Promise<Session | null> {
    const lockKey = `refresh:${session.id}`;
    for (let attempt = 0; attempt < REFRESH_LOCK_ATTEMPTS; attempt++) {
      if (await store.tryLock(lockKey, REFRESH_LOCK_TTL_MS)) {
        try {
          // Someone may have refreshed while we waited for the lock.
          const current = (await store.get(session.id)) ?? session;
          if (!needsRefresh(current)) return current;
          if (!current.refreshToken) return null;
          try {
            const tokens = await oidc.refresh(current.refreshToken);
            const updated: Session = {
              ...current,
              accessToken: tokens.accessToken,
              refreshToken: tokens.refreshToken ?? current.refreshToken,
              idToken: tokens.idToken ?? current.idToken,
              expiresAt: tokens.expiresAt,
            };
            await store.set(updated, config.sessionTtlSeconds);
            return updated;
          } catch {
            await store.delete(current.id);
            return null;
          }
        } finally {
          await store.unlock(lockKey);
        }
      }
      await sleep(REFRESH_LOCK_RETRY_MS);
      const current = await store.get(session.id);
      if (current && !needsRefresh(current)) return current; // another instance finished the refresh
      if (!current) return null; // another instance found the refresh token revoked
    }
    return null; // lock holder never finished; better to sign out than to race
  }

  return async function freshSession(session: Session): Promise<Session | null> {
    if (!needsRefresh(session)) return session;
    if (!session.refreshToken) return null;

    let pending = inFlight.get(session.id);
    if (!pending) {
      pending = refreshWithLock(session).finally(() => inFlight.delete(session.id));
      inFlight.set(session.id, pending);
    }
    return pending;
  };
}

/**
 * Forwards /api/* to the Spring backend. With a session, the access token is attached
 * as Bearer; without one the request goes through unauthenticated and the backend
 * answers 401 where it requires login.
 */
export function apiProxy(store: SessionStore, oidc: OidcClient, config: AuthConfig): Handler<AuthEnv> {
  const freshSession = createTokenRefresher(store, oidc, config);

  return async (c) => {
    const url = new URL(c.req.url);
    const headers: Record<string, string> = {
      ...c.req.header(),
      "x-forwarded-host": c.req.header("host") ?? url.host,
      "x-forwarded-proto": url.protocol.replace(":", ""),
    };
    // The session cookie is ours; the backend never sees it.
    delete headers.cookie;
    delete headers.Cookie;
    // Continue our trace in the backend (Micrometer Tracing reads W3C traceparent).
    if (c.var.traceparent) headers.traceparent = c.var.traceparent;

    if (c.var.session) {
      const session = await freshSession(c.var.session);
      if (!session) {
        clearSessionCookie(c, config);
        return c.json({ error: "session_expired" }, 401);
      }
      headers.authorization = `Bearer ${session.accessToken}`;
    }

    return proxy(`${config.apiUrl}${url.pathname}${url.search}`, { ...c.req, headers });
  };
}

/** Vike universal middleware: exposes pageContext.user and pageContext.csrfToken (see types/vike.d.ts). */
export const userContext = enhance(
  async (_request: Request, context: Universal.Context, runtime: unknown) => {
    const c = (runtime as { hono?: Context<AuthEnv> }).hono;
    const session = c?.get("session") ?? null;
    const user: SessionUser | null = session?.user ?? null;
    return { ...context, user, csrfToken: session?.csrfToken ?? null };
  },
  // A universal *middleware* (no path): it extends the context instead of answering the request.
  { name: "sjodur:user-context", order: MiddlewareOrder.AUTHENTICATION, immutable: false },
);

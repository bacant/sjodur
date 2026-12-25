# Authentication

For the reasoning, see [the explanation of authentication](../explanation/authentication.md).

## Clients

| Client | Type | Used by | Redirect URI in development |
|---|---|---|---|
| `sjodur-web` | confidential, PKCE S256 | frontend server | `http://localhost:3000/auth/callback` |
| `sjodur-mobile` | public, PKCE S256 | no code in this repository | `io.sjodur.app:/oauth2redirect` |

Both add the audience `sjodur-api` to their access tokens.

## Roles

| Realm role | Authority in the backend | In code |
|---|---|---|
| `user` | `ROLE_USER` | `hasRole('USER')` |
| `admin` | `ROLE_ADMIN` | `hasRole('ADMIN')` |

`SecurityConfig.realmRoles` maps every entry of the claim `realm_access.roles` to `ROLE_` plus its name in upper case.

## Test users

Only in the development realm:

| User | Password | Roles |
|---|---|---|
| `anna` | `sjodur` | `user` |
| `nils` | `sjodur` | `user`, `admin` |

Both also have Keycloak's role `offline_access`, which the scope of the same name requires.

## Token validation in the backend

A token is accepted if signature, issuer and expiry are valid and the audience contains `sjodur-api`. Clock skew of up to 60 seconds is tolerated.

## Cookies

| Cookie | Content | Lifetime |
|---|---|---|
| `sjodur_session` | random session id | `SJODUR_SESSION_TTL`, 12 hours by default |
| `sjodur_login` | signed state, nonce, PKCE verifier and return path | 10 minutes |

Both are `HttpOnly`, `SameSite=Lax` and, with an `https` public URL, `Secure`.

The session cookie is set once at login and is not extended by activity. A session ends at the latest after its lifetime.

## Lifetimes

| What | Value | Defined in |
|---|---|---|
| access token | 5 minutes | realm |
| refresh token | one use, then replaced | realm |
| Keycloak session | 30 minutes idle, 12 hours at most | realm |
| offline session | 30 days idle | realm |
| refresh before expiry | 30 seconds | `REFRESH_LEEWAY_MS` |
| refresh lock | 10 seconds | `REFRESH_LOCK_TTL_MS` |

## Frontend interface

| Name | Location | Purpose |
|---|---|---|
| `pageContext.user` | `types/vike.d.ts` | signed-in user or `null` |
| `pageContext.csrfToken` | `types/vike.d.ts` | CSRF token of the session or `null` |
| `useUser()` | `lib/user.ts` | `user`, `isAuthenticated`, `hasRole()` |
| `useApi().apiFetch` | `lib/api.ts` | `fetch` with language and CSRF token |
| `pages/app/+guard.ts` | – | sends anonymous visitors of `/app` to the login |

`hasRole()` reads `user.roles`, which is empty with the realm in this repository, see [HTTP endpoints](http-endpoints.md#frontend-server).

Links to `/auth/*` carry `rel="external"`, so that Vike loads them from the server instead of routing in the browser.

## CSRF protection

A request is checked if it has a session and its method is not `GET`, `HEAD` or `OPTIONS`. The check covers `/api/*` and `/auth/logout`. Both conditions have to hold:

1. The request comes from the same origin, according to `Sec-Fetch-Site` or, in its absence, `Origin`.
2. The CSRF token of the session is in the header `X-CSRF-Token`; for the logout, the form field `_csrf` is accepted as well.

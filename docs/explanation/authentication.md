# Authentication

Sjodur handles financial data, so the first question is what an attacker gains from a flaw in the frontend. The design aims for an answer of *as little as possible*. For names, lifetimes and values, see [the authentication reference](../reference/authentication.md).

## The browser never sees a token

A common setup lets the browser run the login itself and keep the access token in JavaScript. Any script injected into the page can then read the token and use it elsewhere until it expires.

Sjodur uses the *backend for frontend* pattern instead. The frontend server is the OIDC client. It runs the login, keeps the tokens in its session store and gives the browser a random session id in an `HttpOnly` cookie. An injected script could still send requests while the page is open, but it cannot carry the credentials away.

## How a login proceeds

```text
Browser                 Frontend server                  Keycloak
   │  /auth/login             │                              │
   ├─────────────────────────▶│ creates PKCE, state, nonce   │
   │◀── redirect ─────────────┤                              │
   ├──────────────── login page ────────────────────────────▶│
   │◀─────────────── redirect with code ─────────────────────┤
   │  /auth/callback          │                              │
   ├─────────────────────────▶│ checks state, sends code ───▶│
   │                          │◀── tokens ───────────────────┤
   │◀── session cookie ───────┤ checks nonce, stores tokens  │
```

The state between the first and the last step travels in a signed cookie, not in the server's memory. A login that starts on one instance can therefore finish on another.

## The proxy

Requests to `/api` pass through the frontend server. It looks up the session, removes the cookie and attaches the access token. Requests without a session are forwarded as they are, because the decision about public endpoints belongs to the backend. Keeping a second list of public paths in the proxy would only create an opportunity for the two to disagree.

### Refreshing tokens

Access tokens live for five minutes, so the proxy refreshes them often. Keycloak replaces the refresh token on every use and rejects the old one. Two parallel refreshes would therefore end the session, and a page that sends several requests at once would trigger exactly that.

Two layers prevent it. Within one process, concurrent requests share a single refresh. Between processes, a short lock in Redis lets one instance refresh while the others wait and read the result. If the lock holder never finishes, the user is signed out: an unwanted login is better than an undefined state.

## CSRF protection sits at the cookie

A cookie is sent automatically, even for a request another site has triggered. The frontend server owns the cookie, so it also carries the protection. It checks the origin and a token that only pages of Sjodur can know. Each check would be sufficient in most browsers; together they also cover the odd ones.

The backend has CSRF protection switched off, which looks alarming in a review but is correct. It accepts bearer tokens only, and no browser attaches those by itself.

Logging out is a `POST` for the same reason. As a `GET`, an image tag on any website could sign users out.

## Two places for the issuer

A token names its issuer, and the backend compares that name literally. In a deployment, however, the backend reaches Keycloak through an internal address that differs from the public one. Changing the issuer to the internal address would make every token invalid.

The backend therefore gets two settings: the public issuer for the comparison and the internal address for fetching the signing keys.

## Mobile clients

A native app has no origin server and can protect tokens in the keychain of the operating system. It would talk to Keycloak and the backend directly, with the public client `sjodur-mobile`. The backend needs no change for that, because it only ever sees bearer tokens.

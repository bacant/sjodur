# HTTP endpoints

There is no generated OpenAPI specification. This page is maintained by hand.

## Backend

Port 8080. In the browser, `/api` is reached through the frontend server.

| Endpoint | Access | Response |
|---|---|---|
| `GET /api/public/ping` | anyone | `{"status": "ok"}` |
| `GET /api/me` | valid token | `sub`, `name`, `email` and `roles` of the caller |
| `GET /api/admin/ping` | role `admin` | `{"status": "ok", "scope": "admin"}` |
| `GET /actuator/health` and paths below | anyone | health, `/readiness` and `/liveness` |
| `GET /actuator/info` | anyone | `{}` |

Access by path:

| Path | Rule |
|---|---|
| `/api/public/**` | open |
| `/api/**` | valid token |
| `/actuator/health/**`, `/actuator/info` | open |
| other paths below `/actuator` | denied, including `/actuator/metrics` |
| `/swagger-ui/**`, `/v3/api-docs/**` | open, but nothing is served there |
| everything else | denied |

`roles` in the response of `/api/me` contains all granted authorities, for example `ROLE_USER`, `ROLE_OFFLINE_ACCESS` and `FACTOR_BEARER`.

## Frontend server

Port 3000.

| Endpoint | Purpose |
|---|---|
| `GET /healthz` | liveness, `{"status": "ok"}` |
| `GET /auth/login?returnTo=<path>` | starts the login; `returnTo` accepts only paths on the same origin |
| `GET /auth/callback` | return address for Keycloak |
| `POST /auth/logout` | ends the session here and at Keycloak; requires the CSRF token, also as form field `_csrf` |
| `GET /auth/me` | `{"user": …, "csrfToken": …}`, both `null` without a session |
| `POST /log/client` | error reports from the browser, 8 KB at most; answers 204, 400 or 413 |
| `* /api/*` | proxy to the backend |
| everything else | pages and assets, rendered by Vike |

`user.roles` in `/auth/me` and `pageContext.user` comes from the ID token. The Keycloak realm in this repository does not put realm roles there, so the list is empty. `/api/me` has the roles.

## Request headers

| Header | Meaning |
|---|---|
| `Accept-Language` | language of the texts in error responses, `de` (default) or `en` |
| `Authorization: Bearer <token>` | required by the backend; the frontend server adds it |
| `X-CSRF-Token` | required by the frontend server on writes with a session |
| `traceparent` | W3C trace context; continued if present |

Responses carry `X-Trace-Id`. The backend omits it when it rejects a request before the request log, for example with 401.

## Errors from the backend

Errors raised in a controller or service are RFC 9457 problem details with the type `application/problem+json`:

```json
{
  "status": 400,
  "title": "Das hat nicht geklappt",
  "detail": "Bitte prüfe deine Eingaben.",
  "instance": "/api/example",
  "code": "validation_failed",
  "errors": [
    { "field": "amount", "code": "min", "params": { "value": 0 }, "message": "Muss mindestens 0 sein" }
  ],
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736"
}
```

| Field | Meaning |
|---|---|
| `code` | stable identifier, key `problem.<code>` in the message catalog |
| `params` | values for the placeholders of the text; absent if empty |
| `title`, `detail`, `errors[].message` | text in the negotiated language |
| `errors` | only with `validation_failed`; `errors[].code` is the key `validation.<code>` |
| `traceId` | see [Trace a request](../how-to/trace-a-request.md) |

### Problem codes

| Code | Status | Raised by |
|---|---|---|
| `validation_failed` | 400 | invalid request body (`@Valid`) |
| `forbidden` | 403 | `@PreAuthorize` |
| `not_found` | 404 | `NotFoundException` |
| `conflict` | 409 | `ConflictException` |
| `generic` | 500 | every other exception |

`generic` includes exceptions that Spring raises itself: an unknown path, an unsupported method and unreadable JSON are answered with 500, not with 404, 405 and 400.

A missing or invalid token is answered with 401 and an empty body.

### Field error codes

| Constraint | Code | Parameters |
|---|---|---|
| `NotNull`, `NotBlank`, `NotEmpty` | `required` | – |
| `Size`, `Length` | `size` | `min`, `max` |
| `Min`, `DecimalMin` | `min` | `value` |
| `Max`, `DecimalMax` | `max` | `value` |
| `Positive`, `PositiveOrZero` | `min` | – |
| `Negative`, `NegativeOrZero` | `max` | – |
| `Email` | `email` | – |
| any other | its name in lower case | – |

## Errors from the frontend server

The frontend server answers with a short JSON object of its own:

| `error` | Status | Cause |
|---|---|---|
| `cross_site_request_rejected` | 403 | write request from another origin |
| `csrf_token_missing_or_invalid` | 403 | write request without a valid CSRF token |
| `session_expired` | 401 | access token could not be refreshed; `apiFetch` reloads the page |

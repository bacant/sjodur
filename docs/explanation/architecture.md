# Architecture

Sjodur consists of two programs of its own and three it relies on.

```text
Browser ──cookie──▶ frontend server (Hono, Vike) ──Bearer──▶ backend (Spring Boot) ──▶ PostgreSQL
                         │        │                              │
                         ▼        └────── login ──▶ Keycloak ◀───┘ signing keys
                       Redis
                      sessions

Other clients ─────────────── Bearer ──────────────────────▶ backend
```

## The API is the centre

The backend offers one HTTP API and does not know who is calling. The web frontend uses the same endpoints that a mobile app or an integration would. One API keeps business rules in one place, and no client can depend on a shortcut the others do not have.

It also explains what the backend does **not** contain: no sessions, no cookies, no HTML and no knowledge of the login page. It checks a token and answers.

## Why the frontend has a server

The web frontend is more than static files. Its server has three jobs:

- **Rendering.** Pages arrive with content instead of an empty shell.
- **Holding tokens.** The browser gets a session cookie, the tokens stay on the server. [Authentication](authentication.md) explains why.
- **One origin.** The browser talks only to the frontend server, which forwards `/api`. There is no CORS configuration, because there is no second origin.

The price is a second program to operate. The rule that keeps it affordable: the frontend server contains no business logic. If a feature needs a calculation or a stored value, it belongs in the backend.

Vike was chosen for the rendering; [ADR-0002](../adr/0002-vike-frontend-framework.md) records the reasons and the way out.

## What is shared between the halves

Frontend and backend live in one repository but remain separate builds. The backend can be built and tested without Node.js, with one exception: it copies the message catalogs from `frontend/locales/`. This copy is the reason why the backend image is built from the repository root. [Internationalisation](internationalisation.md) explains why the coupling is worth it.

The root Gradle build adds convenience on top. It starts and checks both halves together, and nothing depends on it.

## Backend packages

The packages that exist today are cross-cutting: errors, languages, logging and security. Business features get a package each, with controller, service, repository and DTOs side by side. A change to one feature then touches one directory, and removing a feature means removing a package.

## State

The backend and the frontend server keep nothing between requests that would be lost with the process, once sessions are in Redis. Everything lasting is in PostgreSQL. Both properties together make [running several instances](deployment.md) uneventful.

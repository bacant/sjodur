# Deployment

The unit of deployment is a container image, one for each half. The images know nothing about the platform they run on, because everything specific to it is in `deploy/compose/`.

```text
Internet ──▶ Caddy ─┬─ app domain  ──▶ frontend ×N ──▶ backend ×N
                    ├─ auth domain ──▶ Keycloak
                    └─ API domain  ──▶ backend ×N

             internal network: PostgreSQL, Redis, backup
```

## Why Compose

Sjodur should be easy to run for one household or a small group. Compose on a single host needs no cluster and can be read from top to bottom. The setup is a reference installation: whoever runs Kubernetes finds every necessary setting in it and can translate service by service.

## Three domains

The app, the login and the API are separate addresses. The browser only needs the first two. The API domain exists for clients that bring their own token, and it bypasses the session layer completely. Leaving it out does not affect the web app.

## What is exposed

Only Caddy publishes ports. PostgreSQL, Redis and the backups are in a network without a route to the internet, so a wrong setting in one of them does not open it to the world.

Secrets are in a single `.env` file on the host. The frontend server refuses to start in production with the values from the repository. A forgotten secret thus becomes an immediate, visible failure instead of a silent weakness.

## Why several instances need no special care

Nothing in a request depends on which instance answered the previous one:

- The backend checks a token and keeps no session.
- Login state travels in a signed cookie.
- Sessions, CSRF tokens and refresh locks are in Redis.

Caddy can therefore distribute requests freely. Redis is the part that has to be available: without it, nobody is signed in. Its memory is limited, and when it is full, the least recently used sessions go first, so the effect is a new login rather than a failure.

## Updates

The backend migrates the database when it starts. During an update, the old version can still be running against the new schema. Migrations therefore have to be compatible with the previous version; [CONTRIBUTING](../../CONTRIBUTING.md#database-migrations) states the rule.

Compose replaces containers in place, which means a few seconds without service. Avoiding that is what an orchestrator is for, and for the intended scale it is not worth one.

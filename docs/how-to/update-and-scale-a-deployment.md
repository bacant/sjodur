# Update and scale a deployment

Run all commands in `deploy/compose/` on the host.

## Update to a new version

1. Make sure a recent [backup](back-up-and-restore.md) exists. The backend migrates the database when it starts.
2. Set `SJODUR_VERSION` in `.env` to the new version.
3. Pull and restart:

   ```bash
   docker compose pull && docker compose up -d
   ```

Each service is unavailable for a few seconds while its container is replaced.

## Run several instances

Set `FRONTEND_REPLICAS` and `BACKEND_REPLICAS` in `.env`, then apply them:

```bash
docker compose up -d
```

Caddy finds the new instances through DNS within seconds. Sticky sessions are not needed.

Leave Keycloak, PostgreSQL and Redis at one instance. To spread the app over several hosts, use an orchestrator and shared services for these three.

## Send error digests by e-mail

1. Set these values in `.env`:

   ```ini
   SPRING_PROFILES_ACTIVE=prod,mail
   SJODUR_MAIL_HOST=smtp.example.com
   SJODUR_ALERT_MAIL=ops@example.com
   ```

2. The compose file does not pass on port and sender. If the defaults (`25`, `sjodur@localhost`) do not suit you, add `SJODUR_MAIL_PORT` and `SJODUR_MAIL_FROM` to the `environment` of the `backend` service.
3. Apply the change:

   ```bash
   docker compose up -d backend
   ```

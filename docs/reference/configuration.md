# Configuration

Both services read environment variables. The defaults match the infrastructure in `infra/`.

## Frontend server

In development, the variables can also be set in `frontend/.env`. `frontend/.env.example` is a template.

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | port of the production server |
| `SJODUR_PUBLIC_URL` | `http://localhost:3000` | origin the browser sees; redirect URIs derive from it |
| `SJODUR_API_URL` | `http://localhost:8080` | backend behind the `/api` proxy |
| `SJODUR_OIDC_ISSUER` | `http://localhost:8081/realms/sjodur` | issuer URL of the identity provider |
| `SJODUR_OIDC_CLIENT_ID` | `sjodur-web` | OIDC client |
| `SJODUR_OIDC_CLIENT_SECRET` | development secret | secret of that client |
| `SJODUR_OIDC_SCOPE` | `openid profile email offline_access` | scopes requested at login |
| `SJODUR_SESSION_SECRET` | development secret | signs the login cookie |
| `SJODUR_SESSION_TTL` | `43200` | session lifetime in seconds |
| `SJODUR_COOKIE_SECURE` | `true` if the public URL uses `https` | `Secure` attribute of the cookies |
| `REDIS_URL` | – | session store; sessions are kept in memory without it |
| `LOG_LEVEL` | `info` in production, otherwise `debug` | lowest level logged |
| `LOG_FORMAT` | – | `json` forces JSON in development |

### Production checks

With `NODE_ENV=production`, the server refuses to start if any of these is true:

- the client secret or the session secret has its development value
- the session secret is shorter than 32 characters
- `REDIS_URL` is not set
- cookies are not `Secure`

## Backend

Defined in `application.yml` and `application-prod.yml` in `backend/src/main/resources/`.

| Variable | Default | Meaning |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `local`; `prod` in the image | see [profiles](logging.md#backend-profiles) |
| `SJODUR_DB_URL` | `jdbc:postgresql://localhost:5432/sjodur` | JDBC URL |
| `SJODUR_DB_USER`, `SJODUR_DB_PASSWORD` | `sjodur`, `sjodur` | database credentials |
| `SJODUR_OIDC_ISSUER` | `http://localhost:8081/realms/sjodur`; none in `prod` | issuer, equal to the `iss` claim of the tokens |
| `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_JWK_SET_URI` | – | internal address of the signing keys, if it differs from the issuer |
| `LOGGING_FILE_PATH` | `logs`; `/var/log/sjodur` in `prod` | directory for log files |

Only in the `prod` profile:

| Variable | Default | Meaning |
|---|---|---|
| `SJODUR_VERSION` | `unknown` | `service.version` in the log |
| `SJODUR_ENVIRONMENT` | `production` | `service.environment` in the log |
| `SJODUR_MAIL_HOST`, `SJODUR_MAIL_PORT` | `localhost`, `25` | mail server for error digests |
| `SJODUR_ALERT_MAIL` | `ops@localhost` | recipient of the digests |
| `SJODUR_MAIL_FROM` | `sjodur@localhost` | sender of the digests |

`infra/.env.example` lists the values for a PostgreSQL that does not run in Docker. No program reads it by itself.

## Compose installation

`deploy/compose/.env` configures the installation; `docker-compose.yml` derives the variables of both services from it.

| Variable | Default | Meaning |
|---|---|---|
| `SJODUR_DOMAIN` | – | domain of the app |
| `SJODUR_AUTH_DOMAIN` | – | domain of Keycloak |
| `SJODUR_API_DOMAIN` | `api.` + `SJODUR_DOMAIN` | domain of the API |
| `ACME_EMAIL` | – | contact address for certificates |
| `FRONTEND_IMAGE`, `BACKEND_IMAGE` | `ghcr.io/OWNER/…` | images without tag |
| `SJODUR_VERSION` | `latest` | image tag |
| `SJODUR_ENVIRONMENT` | `production` | environment name in the log |
| `FRONTEND_REPLICAS`, `BACKEND_REPLICAS` | `1` | number of instances |
| `POSTGRES_PASSWORD` | – | database password of `sjodur` |
| `KEYCLOAK_DB_PASSWORD` | – | database password of `keycloak` |
| `KEYCLOAK_ADMIN`, `KEYCLOAK_ADMIN_PASSWORD` | – | bootstrap administrator of Keycloak |
| `SJODUR_OIDC_CLIENT_SECRET` | – | secret of the client `sjodur-web` |
| `SJODUR_SESSION_SECRET` | – | signs the login cookie |
| `SPRING_PROFILES_ACTIVE` | `prod` | backend profiles |
| `SJODUR_MAIL_HOST`, `SJODUR_ALERT_MAIL` | – | mail server and recipient of error digests |
| `LOG_LEVEL` | `info` | log level of the frontend server |
| `BACKUP_KEEP_DAYS` | `14` | retention of the backups |
| `BACKUP_INTERVAL_SECONDS` | `86400` | time between backups |

## Ports in development

| Port | Service |
|---|---|
| 3000 | frontend server |
| 5432 | PostgreSQL (`sjodur` / `sjodur`) |
| 6379 | Redis; unused unless `REDIS_URL` is set |
| 8080 | backend |
| 8081 | Keycloak, admin console `admin` / `admin` |

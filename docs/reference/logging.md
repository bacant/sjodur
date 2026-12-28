# Logging

## Backend profiles

| Profiles | Output | Levels |
|---|---|---|
| `local` (default) | coloured console, log file, job files | `io.sjodur` and SQL at DEBUG, Spring at INFO |
| `prod` | ECS JSON on stdout | `io.sjodur` at INFO, Spring at WARN |
| `prod,file` | also log file and job files | as `prod` |
| `prod,mail` | also error digests by e-mail | as `prod` |

`file` and `mail` can be combined. The configuration is in `backend/src/main/resources/logback-spring.xml`.

## Backend line format

Console and files use the same fields:

```text
2026-09-29 10:48:29.630 [10.0.0.7|8f1c9a…]  INFO [4bf92f3577b34da6a3ce929d0e0e4736] [http-nio-8080-exec-3] [Transaction|42] TransactionService: booked
```

In order: time, `[client address|user id]`, level, trace id, thread, `[entity|entity id]`, logger and message. Missing values stay empty.

## Backend files

| Property | Value |
|---|---|
| Directory | `logging.file.path`, see [Configuration](configuration.md#backend) |
| Main file | `sjodur.log` |
| Job file | `sjodur.<name>.log`, opened by `LogContext.file(name)` |
| Rotation | daily and at 200 MB, compressed |
| Retention | 60 days; the main log also at most 5 GB |

A relative directory is resolved against the working directory, which is `backend/` for `./gradlew bootRun`.

## Error digests

`DigestSmtpAppender` collects errors and sends them together.

| Property | Value |
|---|---|
| Trigger | first event at level ERROR |
| Interval | 5 minutes after the trigger |
| Size | the latest 50 events; the number of dropped ones is reported in Logback's status |
| On shutdown | pending events are sent immediately |

## Frontend server output

pino, configured in `frontend/server/logging.ts`. JSON in production or with `LOG_FORMAT=json`, otherwise readable lines. Values under `cookie`, `set-cookie` and `authorization` are replaced by `[redacted]`.

Page assets are logged at `debug`, `/healthz` not at all.

## Request log

Both services write one line per request. Status 400 and above is logged as WARN, 500 and above as ERROR.

| Fact | Frontend server | Backend |
|---|---|---|
| Covers | everything except `/healthz` | `/api`, after authentication |
| Trace id | `trace.id` | `traceId` |
| Span id | `span.id` | `spanId` |
| User id | `user.id` | `user.id` |
| Client address | `client.address` | `client.ip` |
| Method, path, status, duration | `http.request.method`, `url.path`, `http.response.status_code`, `event.duration_ms` | in `message`, logger `http.request` |
| Service | `service.name` = `sjodur-frontend` | `service.name` = `sjodur-backend` |

The frontend server writes dotted names as flat keys (`"user.id": …`), the backend writes nested objects (`"user": {"id": …}`).

## Browser errors

`reportClientError()` in `frontend/lib/report.ts` sends message, stack, page URL and source to `POST /log/client`. The function is called for uncaught errors, unhandled rejections and errors in Vue components. The server logs them as `client error` at WARN.

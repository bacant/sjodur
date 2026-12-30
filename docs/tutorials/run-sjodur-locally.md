# Run Sjodur locally

In this tutorial you start the whole system on your machine, sign in as a test user and follow one request from the browser to the backend. It takes about ten minutes, most of it downloads.

You need:

- Java 21 or newer
- Node.js 22 or newer with [pnpm](https://pnpm.io)
- Docker, running
- free ports 3000, 5432, 6379, 8080 and 8081

## 1. Get the code

```bash
git clone https://github.com/bacant/sjodur.git
```

```bash
cd sjodur
```

## 2. Start everything

```bash
./gradlew dev
```

This one command installs the frontend dependencies and starts PostgreSQL, Keycloak and Redis in Docker. It then runs the backend and the frontend side by side. Leave it running.

Open a second terminal in the same directory and ask the backend whether it is there:

```bash
curl http://localhost:8080/api/public/ping
```

The answer is:

```json
{"status":"ok"}
```

If the connection is refused, the backend is still starting. Wait a few seconds and repeat the command.

## 3. Meet the API without a login

Ask for the current user:

```bash
curl -i http://localhost:8080/api/me
```

The first line of the answer reads `HTTP/1.1 401`. The API knows nobody yet, so it refuses. In the next step you sign in and get a different answer from the same endpoint.

## 4. Sign in

1. Open <http://localhost:3000>. The start page appears in German, the default language.
2. Click **Anmelden**. The browser moves to Keycloak on port 8081. Keycloak needs up to a minute on its very first start; reload the page if it is not there yet.
3. Sign in as `anna` with the password `sjodur`.

You are back on the start page, and the header now shows *Anna Beispiel*.

## 5. See the whole chain work

Click the name in the header. The page `/app` opens and shows, next to **Backend**:

```text
erreichbar, Token akzeptiert (…)
```

The value in brackets is Anna's user id. To print it, the page called `/api/me`, the endpoint that refused you in step 3. The frontend server took the request, attached Anna's access token and passed it on to the backend.

## 6. Find the request in the log

Look at the latest API requests the backend has seen:

```bash
grep "/api/me" backend/logs/sjodur.log
```

The last line looks similar to this:

```text
2026-12-25 14:20:16.952 [127.0.0.1|d219b4a7-…]  INFO [897144de44427ae435d1870e3a6164d2] [http-nio-8080-exec-3] [|] request: GET /api/me -> 200 (1 ms)
```

Notice that Anna's user id is there again, followed by the trace id of the request. The first terminal shows a line from the frontend server with the same trace id: one request, two services, one id.

Your anonymous call from step 3 is missing here. The backend rejects such requests before they reach the request log.

## 7. Stop

Press **Ctrl+C** in the first terminal. Backend and frontend stop, the containers keep running so that the next start is faster. Stop them too:

```bash
docker compose -f infra/docker-compose.yml stop
```

## What you have seen

You ran all parts of Sjodur, signed in through Keycloak and followed one request by its trace id.

- To change something, continue with [Add an API endpoint](../how-to/add-an-api-endpoint.md).
- To understand why the token stays on the server, read [Authentication](../explanation/authentication.md).
- To look up a command, see [Commands](../reference/commands.md).

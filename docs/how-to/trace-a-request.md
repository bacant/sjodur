# Trace a request

Every request has a trace id that appears in the logs of the frontend server and the backend.

## 1. Get the trace id

Take it from whichever source you have:

- the response header `X-Trace-Id`
- the field `traceId` in an error response of the API
- the text `Support-Kennung: …` (German) or its English counterpart, if a page shows one

## 2. Search the logs

In a deployment, search both services at once from `deploy/compose/`:

```bash
docker compose logs --no-log-prefix frontend backend | grep 897144de44427ae435d1870e3a6164d2
```

In local development, the backend log is a file:

```bash
grep 897144de44427ae435d1870e3a6164d2 backend/logs/sjodur.log
```

The frontend server prints to the terminal that runs it.

In a log store, filter by both field names: the frontend server writes `trace.id`, the backend writes `traceId`.

## 3. Read the result

- **Only the frontend server knows the id.** The request never reached a backend controller. Either the frontend server answered itself, or the backend rejected the token before its request log.
- **Both know it.** The backend line starting with the method and path shows status and duration. An `Unhandled exception` line with the same id has the stack trace.

## Start a trace yourself

Send a `traceparent` header and both services use your id:

```bash
curl -i -H 'traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01' http://localhost:3000/api/public/ping
```

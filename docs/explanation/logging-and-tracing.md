# Logging and tracing

When a user reports an error, the question is always the same: what happened to this one request? The logging is built around answering it. Field names and formats are in [the logging reference](../reference/logging.md).

## One id from browser to backend

```text
Browser ──▶ frontend server ──traceparent──▶ backend
   ◀── X-Trace-Id ──┘                          │
                    log: trace.id              log: traceId
```

The frontend server gives every request a trace id, or continues one it receives. It passes the id on in the W3C header `traceparent`, which the backend's tracing library understands without extra code. Both services log it, and the browser gets it back in a response header.

Because the format is a standard, any proxy or tool in front of Sjodur can start the trace. Spans are not exported anywhere; the ids alone already connect the logs.

The two services do not agree on every field name. Both follow the Elastic Common Schema in outline, but the backend writes the trace id under the name its library uses. A search across both has to look for both names.

## Readable here, structured there

A developer reads logs line by line, a log store reads them field by field. So the same events are coloured text in development and JSON in production.

In production, the log goes to stdout and nowhere else. A container's file system disappears with the container, while its output is collected by the platform. Log files remain available as a profile for installations that want them on a mounted volume.

## Digests instead of single mails

An error mail per error works until the first outage, when hundreds of identical mails arrive and the mailbox becomes the second problem. The digest appender waits five minutes after the first error and sends everything together. A single error still arrives within five minutes, which is quick enough for something nobody watches in real time.

## What is not logged

Sjodur's data is about money and people. Logs are copied, shipped and kept longer than anyone remembers, so they contain ids, counts and states. Amounts, names and e-mail addresses stay out. The frontend server also removes cookies and authorisation headers before writing, as a safety net for the line that logs too much by accident.

Browser errors are reported to the frontend server rather than to an external service. Users of a finance application should not have to wonder who else learns which pages they open.

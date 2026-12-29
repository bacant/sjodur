# Sjodur documentation

The documentation follows [Diátaxis](https://diataxis.fr): four kinds of pages for four different needs. Pick the one that matches what you are trying to do.

| You want to … | Go to |
|---|---|
| get to know Sjodur by running it | [Tutorials](#tutorials) |
| get a specific task done | [How-to guides](#how-to-guides) |
| look up a fact | [Reference](#reference) |
| understand why it works this way | [Explanation](#explanation) |

## Tutorials

- [Run Sjodur locally](tutorials/run-sjodur-locally.md) – start everything, sign in and follow one request through the system

## How-to guides

Development:

- [Add an API endpoint](how-to/add-an-api-endpoint.md)
- [Add or change UI text](how-to/add-or-change-ui-text.md), including a new language
- [Change the Keycloak realm](how-to/change-the-keycloak-realm.md)
- [Log from backend code](how-to/log-from-backend-code.md)
- [Trace a request](how-to/trace-a-request.md)
- [Document code](how-to/document-code.md)
- [Write documentation](how-to/write-documentation.md)

Operations:

- [Deploy to a host](how-to/deploy-to-a-host.md)
- [Update and scale a deployment](how-to/update-and-scale-a-deployment.md)
- [Back up and restore](how-to/back-up-and-restore.md)
- [Fix deployment problems](how-to/fix-deployment-problems.md)

## Reference

- [Repository layout](reference/repository-layout.md)
- [Commands](reference/commands.md)
- [Configuration](reference/configuration.md)
- [HTTP endpoints](reference/http-endpoints.md), including error formats
- [Authentication](reference/authentication.md)
- [Logging](reference/logging.md)
- [Message catalogs](reference/message-catalogs.md)
- [Design tokens](reference/design-tokens.md)
- [Documentation rules](reference/documentation-rules.md) for pages
- [Code documentation rules](reference/code-documentation-rules.md) for comments

## Explanation

- [Architecture](explanation/architecture.md) – the parts and why they are cut this way
- [Authentication](explanation/authentication.md) – why the browser never sees a token
- [Logging and tracing](explanation/logging-and-tracing.md)
- [Internationalisation](explanation/internationalisation.md) – why the API speaks codes
- [Deployment](explanation/deployment.md)
- [Architecture decision records](adr/README.md)

## Design

Agreed concepts for parts that are not built yet:

- [Feature catalog](design/features.md) – what Sjodur is meant to do, by module and phase
- [Data model](design/data-model.md) – the tables of phase 1

# Sjodur backend

Spring Boot application that provides the API. Java 21, Gradle, PostgreSQL.

```bash
./gradlew bootRun
```

starts it on <http://localhost:8080> together with the containers from `infra/docker-compose.yml`.

```bash
./gradlew check
```

checks formatting and runs all tests; Docker has to be running.

## Where to continue

- [Add an API endpoint](../docs/how-to/add-an-api-endpoint.md)
- [Log from backend code](../docs/how-to/log-from-backend-code.md)
- [HTTP endpoints](../docs/reference/http-endpoints.md) and error formats
- [Configuration](../docs/reference/configuration.md#backend)
- [Architecture](../docs/explanation/architecture.md)

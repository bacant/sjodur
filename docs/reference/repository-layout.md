# Repository layout

```text
sjodur/
├── backend/                 Spring Boot application, a Gradle build of its own
│   ├── src/main/java/io/sjodur/
│   │   ├── api/             problem details and the exceptions behind them
│   │   ├── i18n/            message catalogs, language negotiation
│   │   ├── logging/         request log, log context, e-mail digests
│   │   └── security/        resource server, role mapping, /api/me
│   ├── src/main/resources/  application*.yml, logback-spring.xml
│   ├── config/checkstyle/   rules for Javadoc
│   └── Dockerfile           built from the repository root
├── frontend/                Vue 3 and Vike, served by Hono
│   ├── pages/               file-based routes and Vike hooks (+ files)
│   ├── components/          shared components
│   ├── lib/                 API client, i18n, money, problems, error reports
│   ├── locales/             message catalogs, shared with the backend
│   ├── server/              the frontend server
│   │   ├── hono.ts          request pipeline
│   │   ├── logging.ts       request log, trace ids, browser error reports
│   │   └── auth/            login, sessions, CSRF protection, API proxy
│   ├── stores/              Pinia stores
│   ├── styles/app.css       design tokens
│   ├── public/              favicons and brand assets
│   ├── scripts/             licence and catalog checks
│   └── e2e/                 Playwright tests
├── infra/                   PostgreSQL, Keycloak and Redis for development
├── deploy/compose/          reference installation for one host
├── docs/                    this documentation; design/ holds concepts not built yet
├── .github/                 CI, image release, issue and PR templates
├── .githooks/               local checks of commit messages and documentation
├── .vale/                   our own Vale rules; the packages are in `.vale.ini`
└── build.gradle             root build that drives both halves
```

## Tests

| Location | Kind | Needs |
|---|---|---|
| `backend/src/test/` | unit and integration tests (JUnit, Testcontainers) | Docker |
| `frontend/**/*.test.ts` | unit and component tests (Vitest), next to the code | – |
| `frontend/e2e/` | end-to-end tests (Playwright) | a browser; starts the dev server itself |

## Database migrations

Flyway reads migrations from `backend/src/main/resources/db/migration/`. The directory does not exist yet, because there is no schema; Flyway logs `No migrations found` at startup. Hibernate only validates the schema and never changes it (`ddl-auto: validate`).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="frontend/public/brand/sjodur-lockup-horizontal-invers.svg">
    <img src="frontend/public/brand/sjodur-lockup-horizontal.svg" alt="Sjodur" width="360">
  </picture>
</p>

<p align="center">
  Budget book, cash-flow forecasting and investment tracking in one app.<br>
  <sub>From the Icelandic <em>sjóður</em> – “fund”.</sub>
</p>

<p align="center">
  <img alt="Status: pre-alpha" src="https://img.shields.io/badge/status-pre--alpha-orange">
  <img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache%202.0-blue">
  <img alt="Backend: Spring Boot" src="https://img.shields.io/badge/backend-Spring%20Boot-6db33f">
  <img alt="Frontend: Vue 3 + Vike" src="https://img.shields.io/badge/frontend-Vue%203%20%2B%20Vike-42b883">
</p>

---

## What is Sjodur?

Sjodur is a personal finance application built to answer three questions at once:

1. **Where does my money go?** – a household budget book with accounts, categories, recurring transactions and imports.
2. **Where is it heading?** – a cash-flow forecast that projects balances months ahead and lets you play through scenarios (new rent, a raise, a big purchase).
3. **How do my investments fit in?** – a portfolio view for savings plans, ETFs, stocks and other assets, side by side with day-to-day finances.

Most tools do one of these well. Sjodur treats them as one picture, because that is how real households think about money.

> **Status:** Sjodur is in early development. Expect breaking changes, missing features and rough edges. The roadmap below shows what is planned; issues and discussions are open for feedback.

## Principles

- **API first.** The backend exposes a REST API; a generated OpenAPI specification is planned. The web frontend is one client; the planned mobile app is another. No client gets special treatment.
- **Your data is yours.** Export everything at any time in open formats (CSV, JSON). No lock-in, no selling of data, ever.
- **Built for the long run.** Boring, well-supported technology; automated tests; migrations that never lose data; observability from day one.
- **International by default.** All user-facing text goes through i18n. English and German ship first; more languages are welcome.
- **Accessible.** Keyboard navigation, screen-reader friendly components and colour choices that work for colour-blind users (gains and losses are never distinguished by red and green alone).

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Java 21+ (LTS), Spring Boot, Spring Security (OAuth 2 / OIDC), Spring Data JPA, Flyway |
| Database | PostgreSQL |
| API | REST, errors as RFC 9457 problem details; OpenAPI specification planned |
| Frontend | Vue 3, Vike (SSR / file-based routing), Vite, TypeScript, Pinia |
| Testing | JUnit 5, Testcontainers, Vitest, Playwright |
| Observability | Spring Boot Actuator, structured logs, W3C trace ids across both services |
| Tooling | Gradle (backend), pnpm (frontend), Docker Compose (local infrastructure), GitHub Actions (CI) |
| Mobile (planned) | Shares the same API; technology decision tracked in `docs/adr/` |

## Getting started

You need Java 21, Node.js 22 with [pnpm](https://pnpm.io), and Docker.

```bash
git clone https://github.com/bacant/sjodur.git && cd sjodur
```

```bash
./gradlew dev
```

Open <http://localhost:3000> and sign in as `anna` with the password `sjodur`. The tutorial [Run Sjodur locally](docs/tutorials/run-sjodur-locally.md) walks through this step by step.

## Documentation

| You want to … | Start with |
|---|---|
| get to know Sjodur | [Run Sjodur locally](docs/tutorials/run-sjodur-locally.md) |
| get something done | [How-to guides](docs/README.md#how-to-guides) |
| look something up | [Reference](docs/README.md#reference) |
| understand the design | [Architecture](docs/explanation/architecture.md) |

The [overview](docs/README.md) lists all pages.

## Roadmap

The order reflects priorities, not promises. Details live in the [issue tracker](https://github.com/bacant/sjodur/issues) and in [Discussions](https://github.com/bacant/sjodur/discussions).

- [ ] **Phase 1 – Budget book**: accounts, categories, transactions, recurring entries, CSV import, basic reports
- [ ] **Phase 2 – Forecast**: projected balances, scenarios, alerts before an account runs dry
- [ ] **Phase 3 – Investments**: portfolios, savings plans, price updates, allocation view, net-worth timeline
- [ ] **Phase 4 – Mobile app**: native or hybrid client on the same API, offline-capable entry of transactions
- [ ] **Ongoing**: multi-currency, bank connectivity, shared households, data export/import

## Contributing

Contributions are welcome – code, documentation, translations, design and testing. Please read [CONTRIBUTING.md](CONTRIBUTING.md) first; it covers the development workflow, coding conventions and the pull-request checklist.

Found a security issue? Please **do not** open a public issue. [SECURITY.md](SECURITY.md) explains how to report it.

## Brand

The icon is the Icelandic letter *ð*, taken from *sjóður* (“fund”), the word the name comes from. Pronounce the app name “SHOH-dur”; the original is roughly “SJOU-thur”. Logo files are in [`frontend/public/brand/`](frontend/public/brand/), colours in [Design tokens](docs/reference/design-tokens.md). Please do not use the logo to imply endorsement of forks or third-party services.

## License

Sjodur is licensed under the [Apache License 2.0](LICENSE).

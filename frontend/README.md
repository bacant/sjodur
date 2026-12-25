# Sjodur web frontend

Vue 3 and [Vike](https://vike.dev), served by [Hono](https://hono.dev) and styled with Tailwind CSS 4. Needs Node.js 22 or newer and pnpm.

```bash
pnpm install
```

```bash
pnpm dev
```

starts the dev server on <http://localhost:3000>. It forwards `/api` to the backend on port 8080.

```bash
pnpm lint && pnpm test
```

runs the checks for a change. CI also runs `pnpm i18n:check` and `pnpm licenses:check`.

## Conventions

- Text goes through `t("…")`, never directly into a template: [Add or change UI text](../docs/how-to/add-or-change-ui-text.md).
- API calls go through `useApi().apiFetch`, which adds the language and the CSRF token.
- Amounts arrive as strings and are only formatted here, never calculated: see `lib/money.ts`.
- Colours come from the [design tokens](../docs/reference/design-tokens.md).
- The server in `server/` contains no business logic: [Architecture](../docs/explanation/architecture.md).

## Where to continue

- [Repository layout](../docs/reference/repository-layout.md)
- [Commands](../docs/reference/commands.md#frontend)
- [Configuration](../docs/reference/configuration.md#frontend-server)
- [Authentication](../docs/explanation/authentication.md)

# Message catalogs

One JSON file per language in `frontend/locales/`. `de.json` is the reference language.

## Consumers

| Consumer | Access | Fallback |
|---|---|---|
| Frontend | imported by `locales/index.ts`, `useI18n().t(key, params)` | English |
| Backend | copied into the jar as `i18n/*.json`, `Messages.get(key, params)` | German, then the key itself |

The backend build fails if it finds no catalogs.

`de.ts` and `en.ts` in the same directory are not imported anywhere.

## Format

| Convention | Example |
|---|---|
| nested objects, addressed by dotted keys | `problem.not_found` |
| named placeholders, no positional ones | `{min}`, not `{0}` |
| plural forms as separate keys, chosen in code | `items.one`, `items.other` |
| plain text without HTML | – |

## Reserved prefixes

| Prefix | Content |
|---|---|
| `problem.` | one text per [problem code](http-endpoints.md#problem-codes) |
| `validation.` | one text per [field error code](http-endpoints.md#field-error-codes) |

## Checks

`pnpm i18n:check` fails if, compared with `de.json`, a language:

- lacks a key or has an additional one
- uses other placeholders

It also fails on positional placeholders and empty texts.

## Choice of language

| Where | Language |
|---|---|
| Frontend | German until the user switches; the choice is lost when the page reloads |
| API | `Accept-Language`, narrowed to `de` or `en`, otherwise German; `apiFetch` sends the language of the UI |
| Keycloak | `de` or `en`, default German |

Numbers and dates use the locales `de-DE` and `en-IE`.

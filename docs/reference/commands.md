# Commands

## Repository root

| Command | Effect |
|---|---|
| `./gradlew dev` | runs infrastructure, backend and frontend together; Ctrl+C stops backend and frontend |
| `./gradlew infraDown` | stops and removes the infrastructure containers; the data stays |
| `./gradlew check` | backend checks, frontend lint and unit tests |
| `./gradlew build` | production build of both halves |
| `./gradlew clean` | deletes `backend/build` and `frontend/dist` |
| `vale sync` | downloads the Vale packages; needed after cloning and after a change of `.vale.ini` |
| `vale .` | checks documentation and comments |
| `git config core.hooksPath .githooks` | enables the hooks: they check the message, the documentation and the comments of every local commit |
| `echo "…" \| vale --path=COMMIT_EDITMSG` | checks a commit message or a pull request title |

The build looks for `pnpm` on the `PATH` and in the usual install locations. `-Ppnpm.path=…` overrides the result.

## Backend

Run in `backend/`:

| Command | Effect |
|---|---|
| `./gradlew bootRun` | starts the backend on port 8080 and the containers from `infra/docker-compose.yml` |
| `./gradlew check` | formatting, Javadoc and all tests; needs Docker |
| `./gradlew compileJava checkstyleMain` | only the Javadoc rules; fast, without Docker |
| `./gradlew spotlessApply` | formats the Java and Gradle files |

## Frontend

Run in `frontend/`:

| Command | Effect |
|---|---|
| `pnpm install` | installs the dependencies |
| `pnpm dev` | dev server with hot reload on port 3000 |
| `pnpm build` | production build in `dist/` |
| `pnpm start` | runs the production build |
| `pnpm lint`, `pnpm lint:fix` | ESLint, including the comment rules |
| `pnpm format`, `pnpm format:check` | Prettier |
| `pnpm test`, `pnpm test:watch` | Vitest |
| `pnpm test:e2e` | Playwright; needs `pnpm exec playwright install` once |
| `pnpm i18n:check` | compares keys and placeholders of all languages |
| `pnpm licenses:check` | fails on licences outside the allow-list |
| `pnpm licenses:notices` | also writes `THIRD-PARTY-NOTICES.md` |

With `NODE_ENV=production`, the frontend server starts only with production secrets, see [Configuration](configuration.md#production-checks). This also applies to `pnpm prod`, whose compose file does not set them.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`.

| Job | Checks |
|---|---|
| Backend | `spotlessCheck`, `check` |
| Frontend | `licenses:check`, `i18n:check`, `lint`, `test`, `build` |
| Documentation | `vale .` |

`.github/workflows/pr-title.yml` checks the title of a pull request against the [commit message rules](../../CONTRIBUTING.md#commit-messages), also after it was edited. Pull requests from Dependabot are skipped.

`.github/workflows/release.yml` builds and publishes both images for every tag that starts with `v`.

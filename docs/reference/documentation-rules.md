# Documentation rules

[Vale](https://vale.sh) checks documentation, comments in the code and commit messages, in CI and in the Git hooks. Errors fail the build; warnings and suggestions do not. For the workflow, see [Write documentation](../how-to/write-documentation.md).

## Scope

| Checked | Styles |
|---|---|
| all Markdown files | `Sjodur`, `GlobalEnglish` |
| `docs/tutorials/` | also `Tutorial` |
| `docs/how-to/` | also `HowTo`, `SjodurHowTo` |
| `docs/reference/` | also `Reference`, `SjodurReference` |
| `docs/explanation/` | also `Explanation`, `SjodurExplanation` |
| comments in Java | `Sjodur` in part, `Comments`, `Javadoc` |
| comments in TypeScript | `Sjodur` in part, `Comments` |
| commit messages and pull request titles | `Commits`, `Conventional`, `Commitlint`, `SjodurCommits` |

Not checked are `CODE_OF_CONDUCT.md`, `frontend/.agents/`, Vue files, the ADR template and ADRs accepted before these rules existed.

## Packages

| Package | Purpose |
|---|---|
| [GlobalEnglish](https://github.com/jdkato/global-english) | plain English for readers whose first language is another one |
| [`Diataxis`](https://github.com/jdkato/diataxis) | `Tutorial`, `HowTo`, `Reference` and `Explanation` |
| [Comments](https://github.com/jdkato/comments) | open tasks without an owner, commented-out code, Javadoc tags |
| [Commits](https://github.com/jdkato/commits) | Conventional Commits and the rules of commitlint |
| [Std](https://github.com/vale-cli/Std) | needed by GlobalEnglish |

`.vale.ini` pins their versions. It also names the rules that are switched off, each with the reason. `vale sync` downloads the packages; they are not committed.

## General rules

Style `Sjodur`, in `.vale/styles/Sjodur/`:

| Rule | Requires | Reason | Level |
|---|---|---|---|
| `Terms` | one spelling per name: GitHub, PostgreSQL, frontend, e-mail | one term can be searched for | error |
| `BritishEnglish` | British spelling, except *catalog* | consistent with existing texts and identifiers | error |
| `HeadingCase` | headings in sentence case | consistent look | error |
| `Dashes` | a spaced en dash | consistent with existing texts | error |
| `Filler` | no filler words that call a step easy | they help nobody who is stuck | error |
| `LinkText` | link text that names the target | screen readers list links without context | error |
| `CodeLanguage` | a language on every code block | highlighting; `Commands` relies on it | error |
| `Placeholders` | no leftover placeholders or to-do markers | the reader cannot act on them | error |
| `SentenceLength` | at most 35 words per sentence | readable for non-native speakers | warning |

In comments, only `Terms`, `BritishEnglish`, `Filler` and `LinkText` apply.

## Rules per page kind

These supplement the `Diataxis` package:

| Rule | Kind | Requires | Level |
|---|---|---|---|
| `Tutorial.Options` | tutorial | no alternatives | error |
| `SjodurHowTo.Title` | how-to guide | a title in the imperative | error |
| `SjodurReference.Voice` | reference | no advice and no first person | error |
| `SjodurReference.Plans` | reference | only what the code does today | error |
| `SjodurExplanation.Commands` | explanation | no shell commands | error |

## Commit messages

`SjodurCommits` holds the types, the scopes and the lower-case start from [CONTRIBUTING](../../CONTRIBUTING.md#commit-messages). Everything else comes from the Commits package.

# Documentation rules

[Vale](https://vale.sh) checks the rules below in CI, in the `pre-commit` hook and with `vale .` in the repository root. Errors fail the build, warnings do not. For the workflow, see [Write documentation](../how-to/write-documentation.md).

## Scope

| Files | Rules |
|---|---|
| `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `backend/README.md`, `frontend/README.md`, `.github/PULL_REQUEST_TEMPLATE.md`, `docs/**` | general rules |
| `docs/tutorials/`, `docs/how-to/`, `docs/reference/`, `docs/explanation/` | general rules and those of the page kind |
| `docs/adr/0000` to `0002` | none: accepted decisions are not edited, and the template consists of placeholders |

`CODE_OF_CONDUCT.md`, issue templates and `frontend/.agents/` are not checked.

## General rules

| Rule | Requires | Reason | Level |
|---|---|---|---|
| `Terms` | one spelling per name: GitHub, PostgreSQL, frontend, e-mail | one term can be searched for | error |
| `BritishEnglish` | British spelling, except *catalog* | consistent with existing texts and identifiers | error |
| `HeadingCase` | headings in sentence case | consistent look | error |
| `Dashes` | a spaced en dash | consistent with existing texts | error |
| `Filler` | no filler words that call a step easy | they help nobody who is stuck | error |
| `LinkText` | link text that names the target | screen readers list links without context | error |
| `CodeLanguage` | a language on every code block | highlighting; `ExplanationCommands` relies on it | error |
| `Placeholders` | no leftover placeholders or to-do markers | the reader cannot act on them | error |
| `SentenceLength` | at most 35 words per sentence | readable for non-native speakers | warning |

## Rules per page kind

| Rule | Kind | Requires | Level |
|---|---|---|---|
| `TutorialChoices` | tutorial | no alternatives | error |
| `HowToTitle` | how-to guide | a title in the imperative | error |
| `ReferenceVoice` | reference | no advice and no first person | error |
| `ReferencePlans` | reference | only what the code does today | error |
| `ExplanationCommands` | explanation | no shell commands | error |

## Files

| Path | Content |
|---|---|
| `.vale.ini` | which rules apply to which files |
| `.vale/styles/Sjodur/` | one file per rule |

The rules use no external packages, so `vale sync` is not needed.

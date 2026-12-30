# ADR-0003: Diátaxis and Vale for the documentation

- **Status:** accepted
- **Date:** 2026-12-25
- **Deciders:** project maintainers
- **Related:** ADR-0001, [Documentation rules](../reference/documentation-rules.md)

## Context and problem statement

The documentation consisted of one long page per topic. Each mixed instructions, facts, reasons and plans. Readers had to search for the part they needed, and statements about the code went stale unnoticed: the README described an OpenAPI interface, a Gradle task and directories that did not exist.

## Decision drivers

- A reader should find the right page without knowing the code
- Contributors should know where a new text belongs
- Conventions should be checked by a machine, not argued about in reviews
- The effort has to suit a small project

## Considered options

1. Diátaxis as the structure, Vale with a few rules of our own and selected packages
2. Diátaxis, Vale with a published style such as Google or Microsoft
3. One page per topic as before, with a written style guide

## Decision

We chose **Diátaxis with a small Vale style of our own, supplemented by selected packages**.

Diátaxis answers where a text belongs with a question about the reader, which works without knowing the project. Vale can enforce part of that separation, because it applies different rules to different directories. Published styles bring hundreds of rules, contradict our British spelling and would need more exceptions than we have rules. Packages with one narrow purpose do fit: `GlobalEnglish` for readers whose first language is not English, `Diataxis` for the kinds of pages, `Comments` for comments in the code and `Commits` for commit messages. `Std` is included because `GlobalEnglish` needs it. The packages are pinned to fixed versions, and rules that contradict our way of writing are switched off with a reason in `.vale.ini`.

The documentation stays plain Markdown in the repository. A generated website can be added without moving a page.

Two directories hold pages that are none of the four Diátaxis kinds: `docs/adr/` for decisions and `docs/design/` for agreed concepts of parts that are not built yet. Only the general rules apply to them. Plans therefore have a place outside the reference.

## Consequences

**Good**

- Every page has one purpose, and the directory states it
- Reference pages must not mention plans, which was the main source of false statements
- Formal remarks come from CI instead of from reviewers

**Bad / accepted trade-offs**

- A topic is spread over several pages that have to link to each other
- Contributors need another tool and have to download its packages once, or wait for CI
- Vale checks wording, not truth: whether a command works or a link leads anywhere still has to be tried

## More information

- Diátaxis: <https://diataxis.fr>
- Vale: <https://vale.sh>

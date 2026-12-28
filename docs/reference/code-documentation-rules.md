# Code documentation rules

The rules run as part of `./gradlew check` and `pnpm lint`, and thus in the CI jobs *Backend* and *Frontend*. Every violation is an error. For advice on the content, see [Document code](../how-to/document-code.md).

The tools check that a comment exists and is well-formed, not whether it is useful or true. The wording is checked by Vale in the CI job *Documentation*, see [Documentation rules](documentation-rules.md).

## Java

Checkstyle, configured in `backend/config/checkstyle/checkstyle.xml`:

| Rule | Requires |
|---|---|
| `JavadocPackage` | a `package-info.java` in every package |
| `MissingJavadocType` | a comment on every type that is not private |
| `MissingJavadocMethod` | a comment on public methods of public types |
| `SummaryJavadoc` | a first sentence that ends with a full stop |
| `JavadocMethod` | tags that match the signature |
| `NonEmptyAtclauseDescription` | a text after every tag |
| `InvalidJavadocPosition` | comments placed where tools find them |

The compiler option `-Xdoclint:all,-missing` rejects broken links, unknown tags and invalid HTML.

Exempt are constructors, overridden methods, getters and setters, methods with a very short body, and tests.

## TypeScript

ESLint with `eslint-plugin-jsdoc`, for `lib/`, `server/`, `stores/` and the scripts of `components/`:

| Rule | Requires |
|---|---|
| `require-jsdoc` | a comment on exported functions, classes, interfaces and types |
| `require-description` | a text, not only tags |
| `check-param-names`, `check-tag-names` | tags that match the signature and exist |
| `no-types` | no types in comments; TypeScript has them |
| `no-bad-blocks` | `/**` where a comment contains tags |

Exempt are names that are not exported, constants and tests.

## Vue

| Rule | Requires |
|---|---|
| `sjodur/vue-header-comment` | an HTML comment at the start of every component |

The rule is defined in `frontend/scripts/eslint-vue-header-comment.ts`.

## Optional everywhere

`@param` and `@return` are not required. If present, they have to be correct.

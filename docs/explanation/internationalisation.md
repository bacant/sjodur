# Internationalisation

Sjodur follows one rule for text: **clients translate, the backend speaks codes.** The rules for the files are in [Message catalogs](../reference/message-catalogs.md).

## Why the API returns codes

When something goes wrong, the backend answers with a code such as `not_found` plus the values that belong to it. The frontend looks up the sentence.

Codes have practical advantages:

- Switching the language needs no round trip.
- A code is stable while wording changes, so a client can react to it.
- A client can phrase the same problem in the way that suits its screen.

## Why the backend can translate anyway

The error response also contains a finished sentence in the language the client asked for. It serves everyone who does not have a catalog: a developer with `curl`, an integration, a log. Text that leaves the system without a client, such as an e-mail, has to be rendered by the backend in any case.

## One catalog for both

If both halves can translate, they need the same texts, and two copies would drift apart. The catalogs therefore exist once, and the backend copies them into its jar during the build.

They live in the frontend because most of the text is used there. The cost is that the backend build needs a directory outside its own. The build fails loudly if the files are missing, because a backend that answers with bare keys would be worse.

Sharing also limits the format. Both sides have to render the same string, so the catalogs avoid everything only one of them supports: no plural syntax, no HTML, no positional placeholders.

## German first

German is the reference language and the default. A new key starts there, and the check compares every other language against it. Having one reference makes *missing* and *superfluous* well-defined; with equal languages, a difference would only say that two files disagree.

The fallbacks differ, though. The frontend falls back to English for a missing text, the backend to German. The check in CI keeps this from being visible.

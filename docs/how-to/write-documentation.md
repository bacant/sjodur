# Write documentation

## 1. Choose the kind of page

| The reader … | Kind | Directory |
|---|---|---|
| is new and wants to learn by doing | tutorial | `docs/tutorials/` |
| knows what they want to achieve | how-to guide | `docs/how-to/` |
| needs a fact while working | reference | `docs/reference/` |
| wants to understand the reasons | explanation | `docs/explanation/` |

If a page answers two of these, split it and link the halves. A decision with lasting consequences is an [architecture decision record](../adr/README.md) instead.

## 2. Write it

- **Tutorial:** one path without choices. Show the result of every step.
- **How-to guide:** a title in the imperative, then steps. Leave out background.
- **Reference:** describe what the code does today, in tables where possible. Copy names from the code.
- **Explanation:** prose about reasons and trade-offs. Link to a guide instead of showing commands.

Try every command you write down. Then add the page to [the overview](../README.md).

## 3. Check it with Vale

Install [Vale](https://vale.sh/docs/install) once, for example with Homebrew:

```bash
brew install vale
```

or with Go, in the version CI uses:

```bash
go install github.com/vale-cli/vale/v3/cmd/vale@v3.33.1
```

Run it in the repository root:

```bash
vale .
```

Errors fail the build, warnings do not. [Documentation rules](../reference/documentation-rules.md) explains each rule.

To have every commit checked before it is made, enable the repository's hooks once:

```bash
git config core.hooksPath .githooks
```

## Make an exception

If a rule is wrong for one passage, switch it off there and only there:

```markdown
<!-- vale Sjodur.Terms = NO -->

The compose service is called Postgres.

<!-- vale Sjodur.Terms = YES -->
```

If you need the same exception twice, change the rule in `.vale/styles/Sjodur/` instead.

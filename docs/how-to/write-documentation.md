# Write documentation

## 1. Choose the kind of page

| The reader … | Kind | Directory |
|---|---|---|
| is new and wants to learn by doing | tutorial | `docs/tutorials/` |
| knows what they want to achieve | how-to guide | `docs/how-to/` |
| needs a fact while working | reference | `docs/reference/` |
| wants to understand the reasons | explanation | `docs/explanation/` |

If a page answers two of these, split it and link the halves. A decision with lasting consequences is an [architecture decision record](../adr/README.md) instead. A concept for something that is not built yet goes to `docs/design/`; once it is built, its facts move to the reference.

## 2. Write it

- **Tutorial:** one path without choices. Show the result of every step.
- **How-to guide:** a title in the imperative, then steps. Leave out background.
- **Reference:** describe what the code does today, in tables where possible. Copy names from the code.
- **Explanation:** prose about reasons and trade-offs. Link to a guide instead of showing commands.

Try every command you write down. Then add the page to [the overview](../README.md).

## 3. Set up Vale

You need this once per clone. Install [Vale](https://vale.sh/docs/install) 3.32 or newer, for example with Homebrew:

```bash
brew install vale
```

Enable the hooks:

```bash
git config core.hooksPath .githooks
```

From now on, every commit is checked before it is made. The first one downloads the packages named in `.vale.ini`.

## 4. Check everything

Download the packages, unless a hook has done it already:

```bash
vale sync
```

Then run Vale in the repository root:

```bash
vale .
```

Errors fail the build, warnings and suggestions do not. [Documentation rules](../reference/documentation-rules.md) explains each rule.

## Make an exception

If a rule is wrong for one passage, switch it off there and only there:

```markdown
<!-- vale Sjodur.Terms = NO -->

The compose service is called Postgres.

<!-- vale Sjodur.Terms = YES -->
```

If you need the same exception twice, change the rule in `.vale/styles/` or switch it off in `.vale.ini` instead.

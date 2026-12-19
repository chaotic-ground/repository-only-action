# repository-only-action

Fails a pull request titled `feat` or `fix` when every file it changes is part
of the repository rather than the program: documentation, CI, settings and the
like. Such a title becomes the squash commit's subject, which release-please
reads, so the change would be listed in the changelog and would move the
version. Any other type (`docs:`, `ci:`, `chore:`, ...) is left alone.

Use at your own risk.

## Usage

```yaml
name: Semantic pull request

on:
  pull_request:
    types: [opened, edited, synchronize, reopened]

permissions: {}

jobs:
  repository-only:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      pull-requests: read
    steps:
      - uses: chaotic-ground/repository-only-action@<commit SHA>  # vX.Y.Z
        with:
          paths: |
            docs/*
            *.md
            LICENSE
            .github/*
```

`edited` makes the check run again when the title changes. No checkout is
needed; the changed files come from the API. Pin the commit SHA of a
[release](https://github.com/chaotic-ground/repository-only-action/releases); there is
no moving `v1` tag.

## Inputs

| Name | Default | Meaning |
| --- | --- | --- |
| `paths` | (required) | Newline-separated patterns for files that are the repository, not the program. |

Patterns are matched against the whole path the way a shell `case` statement
matches: `*` matches any characters, `/` included, and `?` matches one. So
`*.md` covers Markdown files in every directory, `docs/*` covers everything
under `docs/`, and `LICENSE` covers only the top-level file. A pull request
with one file outside the patterns may use any type.

Outside a pull request the action does nothing.

## Development

```sh
node --test
```

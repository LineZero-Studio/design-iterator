# design-iterator

`design-iterator` is a deterministic, source-first workflow for AI coding agents. It generates isolated design variants, validates them, asks the user to choose, promotes only the selected source artifact, and removes the temporary batch after promotion.

The behavioral source of truth is [`SKILL.md`](./SKILL.md). The optional machine-readable manifest reference is [`manifest.schema.json`](./manifest.schema.json).

## Use In 60 Seconds

1. Download or clone this repo.
2. Open [`SKILL.md`](./SKILL.md).
3. Copy the universal starter prompt at the bottom.
4. Paste it into OpenCode, Codex, Claude Code, Cursor, or another coding agent.
5. Provide a target path and design brief.
6. Review the generated variants and reply with `1`, `2`, `3`, or `none`.

Example request:

```text
Use design-iterator on app/page.html. Explore a sharper landing page for a premium SaaS analytics product.
```

No server, package manager, build command, or install step is required to use the skill text.

## What It Guarantees

- The original target is not modified while variants are generated.
- Every iteration contains a promotable source artifact.
- Previews are optional comparison layers, not the source of truth.
- Generated batches live under `iterations/` and are ignored by default.
- The manifest records target type, retry state, design temperature, artifacts, previews, selection, and feedback.
- Promotion only happens after the user explicitly chooses an iteration.
- Cleanup only removes the current generated `iterations/` folder after successful promotion.

## Deterministic Workflow

The skill uses this fixed state machine:

```text
intake -> classify_target -> prepare_workspace -> generate_batch -> validate_batch -> present_choices -> retry_or_promote -> cleanup
```

Agents must validate generated batches before presenting choices. If the user chooses `none`, the agent records feedback, lowers design temperature, regenerates improved variants, and stops at the retry limit.

## Target Types

### Page

Use for full-page or static design targets.

Default output:

```text
iterations/1/index.html
iterations/2/index.html
iterations/3/index.html
iterations/switcher.js
iterations/manifest.json
```

### Source File

Use for other editable source files.

Default output mirrors the original path under each iteration and usually uses `preview_strategy: "source-only"`.

## Repository Shape

```text
SKILL.md              # deterministic agent protocol
manifest.schema.json  # optional manifest reference for maintainers and agents
README.md             # quick start and overview
demo/                 # static example outputs generated from the protocol
.gitignore            # ignores generated iteration batches by default
```

## Demos

- Demo index: [`demo/index.html`](./demo/index.html)
- Page target demo: [`demo/page/iterations/1/index.html`](./demo/page/iterations/1/index.html)

The demos are examples, not runtime dependencies. They can be opened as static files.

## Maintainer Notes

- Keep `SKILL.md` as the normative behavior contract.
- Keep `manifest.schema.json` aligned with the manifest section in `SKILL.md`.
- Do not add required install or build steps unless the project explicitly changes scope.
- Demo `iterations/` folders are allowlisted in `.gitignore`; ordinary generated `iterations/` folders remain ignored.

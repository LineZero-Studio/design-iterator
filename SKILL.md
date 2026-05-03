---
name: design-iterator
description: Deterministic source-first workflow for generating isolated design iterations, validating them, collecting explicit user selection, safely promoting only the chosen artifact, and cleaning up temporary batches.
---

# Design Iterator

## Purpose

`design-iterator` makes coding agents explore multiple design directions without changing the final target until the user explicitly chooses one.

The workflow is deterministic by default. Agents must follow the state machine, schemas, file paths, validation gates, and promotion rules in this file. Visual previews are helpful comparison layers, but source artifacts are always the source of truth.

## Operating Contract

Agents must satisfy these rules for every run:

- Do not modify the original target while generating iterations.
- Generate source artifacts before preview artifacts.
- Generate exactly 3 iterations unless the user explicitly requests a different count.
- Use iteration ids as strings: `"1"`, `"2"`, and `"3"`.
- Write a manifest at `iterations/manifest.json` before presenting choices.
- Keep `selection` as `null` until the user explicitly chooses an iteration.
- Never promote an iteration after implicit preference, vague feedback, or silence.
- Never clean up `iterations/` before a successful explicit promotion.
- Ensure `.gitignore` contains `**/iterations/` before generation. If demo fixtures need to be committed, allowlist only those demo paths.
- If a rule cannot be satisfied, stop and report the blocker instead of guessing.

## State Machine

The workflow has exactly these states:

1. `intake`
2. `classify_target`
3. `prepare_workspace`
4. `generate_batch`
5. `validate_batch`
6. `present_choices`
7. `retry_or_promote`
8. `cleanup`

Complete each state before moving to the next state. Do not skip validation.

### 1. Intake

Required inputs:

- `original_target_path`: path to the file or folder that should eventually receive the selected design.
- `design_brief`: short description of what the variants should explore.
- `target_type`: optional if it can be inferred.

If any required input is missing, ask one concise question that requests all missing fields at once.

Question template:

```text
What target path should I iterate on, and what design brief should the variants follow?
```

If only target type is ambiguous, ask:

```text
Should this target be treated as page or source_file?
```

### 2. Classify Target

Set `target_type` using this deterministic order:

1. Use the user's explicit `target_type` when provided.
2. Use `page` for full-page/static HTML routes, page files, or folders intended to render as complete pages.
3. Use `source_file` for all other editable source files.
4. Ask the target-type question if both target types are equally plausible.

Allowed `target_type` values:

- `page`
- `source_file`

### 3. Prepare Workspace

Before generating variants:

- Check whether `.gitignore` exists.
- Add `**/iterations/` if it is missing.
- Do not remove existing `.gitignore` entries.
- Do not delete an existing `iterations/` folder unless the user explicitly confirms it is disposable.
- If an existing `iterations/manifest.json` exists, treat it as an active batch and ask whether to continue, replace, or cancel.

### 4. Generate Batch

Create this structure for a default 3-iteration batch:

```text
iterations/
  manifest.json
  switcher.js              # only when preview pages are created
  1/
  2/
  3/
```

All paths stored in the manifest must use forward slashes.

Use these deterministic defaults:

- `promotion_fallback`: `"../../"`
- `retry_limit`: `2`
- `retries_used`: `0` for a new batch
- `design_temperature.current`: `"high"` for a new target/design brief
- `design_temperature.schedule`: `["high", "medium", "low"]`
- `design_temperature.decay`: `"lower after each feedback/retry cycle"`
- `selection`: `null`
- `feedback_history`: `[]` unless carrying forward explicit feedback from a retry

Variant labels must be short and descriptive. Do not use labels as selection state.

### 5. Validate Batch

Before presenting choices, verify every applicable validation gate in this file. If validation fails, fix the batch and validate again. Do not ask the user to choose from an invalid batch.

### 6. Present Choices

After validation succeeds, respond with:

- The preview path for each iteration when previews exist.
- The source artifact path for each iteration.
- One exact selection prompt.

Selection prompt:

```text
Which iteration should I promote: 1, 2, 3, or none?
```

### 7. Retry Or Promote

If the user chooses `none`:

- Record the user's feedback in `feedback_history`.
- Increment `retries_used` by 1.
- Lower `design_temperature.current` one step when possible.
- Regenerate exactly 3 improved variants.
- Preserve the same `original_target_path`, `target_type`, `promotion_fallback`, and `retry_limit`.
- Stop retrying when `retries_used` equals `retry_limit`; present the current choices and state that the retry limit has been reached.

If the user chooses `1`, `2`, or `3`:

- Set `selection` in the manifest to the chosen id before promotion.
- Promote only the selected promotable source artifact.
- Do not promote preview files unless the user explicitly asks for them.
- If `original_target_path` is unavailable, resolve the destination using `promotion_fallback` from the selected iteration folder.

### 8. Cleanup

After successful promotion:

- Delete only the current `iterations/` folder.
- Do not delete demo fixtures, unrelated generated files, or user changes.
- Report what was promoted and what was removed.

## Manifest Contract

`iterations/manifest.json` is required for every batch.

Required top-level fields:

- `schema_version`: must be `"1.0"`.
- `target_type`: one of `"page"` or `"source_file"`.
- `created_at`: ISO 8601 UTC timestamp.
- `original_target_path`: user target path using forward slashes.
- `promotion_fallback`: must be `"../../"` unless the user explicitly requests another fallback.
- `retry_limit`: integer, default `2`.
- `retries_used`: integer, default `0`.
- `design_temperature`: object with `current`, `schedule`, and `decay`.
- `preview_strategy`: one of `"page-preview"`, `"custom-preview"`, or `"source-only"`.
- `iterations`: array of iteration objects.
- `selection`: `null` or the selected iteration id as a string.
- `feedback_history`: array of feedback objects.

Required iteration fields:

- `id`: string iteration id.
- `label`: short human-readable label.
- `artifact_path`: promotable source artifact path.
- `preview_path`: required only when a preview exists.

Required feedback fields when feedback exists:

- `at`: ISO 8601 UTC timestamp.
- `feedback`: exact or concise summary of user feedback.
- `retries_used_after`: retry count after applying the feedback.
- `design_temperature_after`: temperature after applying the feedback.

## Target Type Rules

### Page Targets

For `page` targets:

- Put each page variant at `iterations/<id>/index.html`.
- Treat `iterations/<id>/` as the promotable artifact when the page has support files.
- Keep support files inside the same iteration folder.
- Use `preview_strategy` of `"page-preview"` when the page can be opened directly.
- Create exactly one shared `iterations/switcher.js` when previews exist.
- Every page preview must load `../switcher.js`.
- The switcher must inject exactly one fixed or absolute element with id `__design_iterator_switcher`.
- The switcher must navigate between `../1/index.html`, `../2/index.html`, and `../3/index.html` for a default batch.

Page iteration objects must include:

- `id`
- `label`
- `artifact_path`
- `entry_path`
- `support_paths`
- `preview_path` when previews exist

### Source File Targets

For `source_file` targets:

- Mirror the original target path under each iteration.
- Preserve the file's public contract and project conventions.
- Use `preview_strategy` of `"source-only"` unless there is an obvious safe preview path.
- Do not invent a preview framework, server, build step, or package manager requirement.

Source file iteration objects must include:

- `id`
- `label`
- `artifact_path`
- `preview_path` only when a preview exists

## Validation Gates

### Pre-Generation Gate

- Required inputs are known or a single concise question has been asked.
- `target_type` is set to an allowed value.
- `.gitignore` contains `**/iterations/`.
- No active `iterations/` batch will be overwritten without explicit user confirmation.

### Source Artifact Gate

- Each iteration has one promotable source artifact.
- The original target has not been modified.
- Paths mirror the target-type rules.
- Source file variants preserve public contracts and project conventions.

### Preview Gate

- `preview_strategy` matches the generated preview artifacts.
- `switcher.js` exists only when preview pages exist.
- Every preview page loads `../switcher.js` when a switcher exists.
- The switcher injects exactly one element with id `__design_iterator_switcher`.

### Manifest Gate

- `iterations/manifest.json` exists.
- Required fields are present.
- Enum values are valid.
- `iterations.length` matches the generated count.
- Every path in the manifest points to an existing artifact.
- `selection` is `null` before explicit user choice.

### Promotion Gate

- The user explicitly selected a valid iteration id.
- The selected artifact exists.
- Only the selected source artifact will be copied to the target.
- Preview files and unselected iterations will not be promoted unless explicitly requested.

### Cleanup Gate

- Promotion succeeded.
- Only the current generated `iterations/` folder will be deleted.
- No unrelated files or user changes will be removed.

## Universal Starter Prompt

Copy this prompt into OpenCode, Codex, Claude Code, Cursor, or another coding agent.

```text
Use the public design-iterator workflow from SKILL.md as a deterministic protocol. Follow its state machine exactly: intake, classify_target, prepare_workspace, generate_batch, validate_batch, present_choices, retry_or_promote, cleanup. If target path, design brief, or target type is missing and cannot be inferred, ask one concise question for all missing information before generating. Use target_type "page" for full-page/static design targets and "source_file" for other editable source files. Do not modify the original target while generating iterations. Ensure .gitignore contains **/iterations/. Generate exactly 3 variants by default under iterations/1, iterations/2, and iterations/3 using string ids "1", "2", and "3". Create source artifacts first; previews are optional and are not the source of truth. Create iterations/manifest.json with schema_version "1.0", target_type, created_at, original_target_path, promotion_fallback "../../", retry_limit 2, retries_used 0, design_temperature { current "high", schedule ["high", "medium", "low"], decay "lower after each feedback/retry cycle" }, preview_strategy, iterations, selection null, and feedback_history []. For page targets, write iterations/<id>/index.html, keep support files in the same folder, use preview_strategy "page-preview" when directly previewable, and create one shared iterations/switcher.js that injects exactly one fixed or absolute element with id __design_iterator_switcher. For source_file targets, mirror the original target path under each iteration, preserve the file's public contract and project conventions, and use preview_strategy "source-only" unless there is an obvious safe preview path. Validate the batch against every SKILL.md validation gate before presenting choices. Then ask exactly: Which iteration should I promote: 1, 2, 3, or none? If I choose none, record feedback, increment retries_used, lower design_temperature.current one step when possible, regenerate improved variants, and stop retrying at retry_limit. If I choose an iteration, set selection to that id, promote only the selected source artifact to original_target_path, do not promote preview files unless explicitly requested, then delete only the current iterations/ folder after successful promotion.
```

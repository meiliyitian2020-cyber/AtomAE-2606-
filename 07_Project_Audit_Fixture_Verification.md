# Project Audit Fixture Verification

## Goal

Use one small AE fixture project plus one TaoAtom click to replace most manual Tools-button validation.

## Fixture Project

Create or open a minimal AE project that intentionally contains:

- Main comp, precomp, and nested precomp
- AV layer, shape layer, text layer, solid, null, adjustment layer, camera, and light
- Masked layer and track matte relationship
- Parent/child layer relationship
- Normal expression and, optionally, one controlled expression error
- Keyframes on transform properties
- Several effects
- Text layer with a real font and visible content
- Audio layer or footage with audio
- Image/video footage, plus optional missing/duplicate footage cases
- Time stretch, time remap, work area, varied comp duration/FPS/resolution where practical
- Chinese/non-ASCII names, long names, duplicate names where practical

## One-Click Path

Path: `AE > Window > Extensions > TaoAtom（重构ing） > Tools > Run All Diagnostics`

Expected panel result:

```text
Project audit complete: X/Y ok, Z errors.
```

Expected exported files under the extension `.tool-exports` directory:

- `*_project_audit.json`
- `*_project_audit.txt`
- `*_project_audit.md`

## JSON Contract

The JSON file must contain:

- `schema`: `taoatom.projectAudit.v1`
- `version`: current panel version, for example `V6.8.6`
- `projectPath`
- `total`
- `okCount`
- `errorCount`
- `durationMs`
- `results`

Each `results[]` entry must contain:

- `id`
- `label`
- `group`
- `status`
- `durationMs`
- `outputChars`
- `outputText`
- optional `error`

## Safety Boundary

The audit must not run:

- checkpoint create/prune/revert
- save project
- run script
- preview rendering
- any authorization, encryption, trial, payment, license, seat, or entitlement logic

## Handoff

Send the exported `*_project_audit.json` back to Codex. Codex can then compare the JSON outputs against the expected fixture contents and identify which detector is wrong, missing, or too broad.

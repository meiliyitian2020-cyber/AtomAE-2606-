# V7.2.4 Agent Evidence Order Gate

Date: 2026-06-15

## Goal

Make Agent completion evidence stricter and easier to audit from Chat and runtime logs.

An AE request should not be treated as verified if the first observed tool is not `initialize_session`, if a tool/runtime error occurred, or if a mutation preview appears before the mutation tool.

## Changes

- `analyzeAgentRunEvidence()` now reads both `detail.name` and `detail.toolName`, so provider runtime events from Codex/Claude/OpenCode count correctly.
- The first observed AE tool is recorded as `firstToolName`.
- AE-specific runs are marked `needs_verification` when the first observed tool is not `initialize_session`.
- Tool/runtime errors are recorded through `hasToolError` and `failedTools`.
- Mutation-like runs are marked `needs_verification` when `preview_frames` is observed before `run_extendscript`.
- Evidence output now includes:
  - first tool
  - tool errors
  - tool order

## Automated Verification

- `node --check TaoAtom\app.js` passed.
- Installed CEP `app.js` syntax check passed.
- Static search in installed CEP `app.js` confirms:
  - `First observed AE tool`
  - `Tool errors`
  - `Tool order`
  - `detail.name || detail.toolName`

## Manual AE Validation Path

1. Reload TaoAtom in AE.
2. Send an AE read-only prompt: `帮我看一下当前 AE 工程里有哪些主要合成和图层。`
3. Expected: evidence card shows `First tool: initialize_session`.
4. Expected: `Tool order` lists `initialize_session` before follow-up inspection tools.
5. Send a visual edit prompt: `给当前合成中心加一个红色圆形，做一个 1 秒缩放动画，然后给我预览。`
6. Expected: evidence card shows `run_extendscript: Y`, `Checkpoint: Y`, `Preview: Y`, and no tool errors.
7. If any tool fails, expected final status is `Agent evidence needs verification`, not completed.

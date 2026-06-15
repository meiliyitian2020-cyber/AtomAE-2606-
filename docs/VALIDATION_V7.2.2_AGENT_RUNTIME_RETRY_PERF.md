# V7.2.2 Agent Runtime Retry And Send-Path Performance

Date: 2026-06-15

## Evidence Sources

- `%APPDATA%\Adobe\CEP\extensions\TaoAtom（重构ing\.runtime-logs\latest.log`
- `%APPDATA%\Adobe\CEP\extensions\TaoAtom（重构ing\.runtime-logs\run-1781494125178.log`
- `%APPDATA%\Adobe\CEP\extensions\TaoAtom（重构ing\.runtime-logs\run-1781492207191.log`
- `%APPDATA%\Adobe\CEP\extensions\TaoAtom（重构ing\.runtime-logs\bootstrap.log`

## Findings

- Bootstrap/chunk eval is not the main 20s startup bottleneck. June 15 bootstrap entries show app chunk eval completing in under one second.
- The older ExtendScript-only computation path is not acceptable for complex logic. The June 15 logs show a failed solver path and an about 200s Agent stall.
- The workflow/compute/apply/preview path is worth borrowing from the copy version because the logs show real tool calls, AE mutation, checkpoints, and preview output.
- Codex app-server / runtime retry remains unstable when a turn stalls; retry must preserve useful session facts instead of restarting blind.

## Changes

- Added `runtime.stallRetryPreservesSession`, defaulting to true.
- Changed stall retry so it preserves `resumeSessionId` when possible.
- Added a compact `<retry_context>` block containing failure reason, runtime session id, and latest checkpoint id.
- Reduced send-path validation writes: fresh cached model health no longer forces full app state persistence, and gate checks only save when meaningful content changes.

## Automated Verification

- `node --check TaoAtom\app.js` passed.
- Static search confirms `Preserving agent session on stall retry` exists.
- Static search confirms `resumeSessionId = ""` is only retained for the explicit disabled-preservation branch and local initialization.

## Manual AE Validation Path

1. Reload TaoAtom in AE.
2. Select Codex.
3. Send a natural AE request, such as: `帮我看一下当前 AE 工程里有哪些主要合成和图层，并告诉我你准备怎么处理。`
4. Expected: Chat starts real runtime/MCP flow, not `Mode: local_intent`.
5. If a stall occurs and retry starts, check `latest.log` for `Preserving agent session on stall retry`.
6. Expected: retry prompt includes `<retry_context>` and does not lose the latest checkpoint/session facts.

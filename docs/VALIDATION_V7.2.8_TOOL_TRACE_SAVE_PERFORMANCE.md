# V7.2.8 Tool Trace Save Performance

Date: 2026-06-15

## Goal

Reduce UI stalls during Agent tool-heavy runs.

Each MCP tool previously wrote app state for both the call card and the result/error card. For a run with many tools, this doubled synchronous state writes.

## Changes

- `appendSessionMessage()` now supports an internal `skipSave` meta flag.
- `skipSave` is removed from persisted message metadata before storage.
- `appendToolTrace()` sets `skipSave: true` only for `phase === "call"`.
- Tool result/error cards still save app state, preserving durable evidence.
- Attachment/session/user/assistant messages still save normally.

## Automated Verification

- `node --check TaoAtom\app.js` passed.
- Installed CEP `app.js` syntax check passed.
- Static search in installed CEP `app.js` confirms:
  - `var skipSave = !!normalizedMeta.skipSave`
  - `if (!skipSave) saveAppState()`
  - `skipSave: phase === "call"`

## Manual AE Validation Path

1. Reload TaoAtom in AE.
2. Send a prompt that causes multiple tool calls, such as: `帮我检查当前工程、选中图层、素材缺失和关键帧。`
3. Expected: UI still shows call/result activity cards.
4. Expected: final result/error evidence remains persisted.
5. Expected: interaction feels less blocked during the tool-call start phase.

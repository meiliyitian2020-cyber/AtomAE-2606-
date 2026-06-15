# V7.2.9 Agent Checkpoint Prune Tool

Date: 2026-06-15

## Goal

Let the Agent clean explicitly selected checkpoints while preserving the no-broad-delete rule.

The product goal requires users to list, revert, and clean checkpoints by explicit id. The Agent flat list previously had list/revert but did not expose prune.

## Changes

- Added `prune_checkpoints` to `runtime-mcp-agent-flat-list.js`.
- Added Codex prompt guidance: use it only after the user clearly asks and explicit checkpoint ids are known.
- Added Claude prompt tool entry.
- Added OpenCode dangerous-operation guidance: `prune_checkpoints` only with explicit checkpoint ids.

## Automated Verification

- `node --check TaoAtom\assets\runtime-mcp-agent-flat-list.js` passed.
- `node --check TaoAtom\app.js` passed.
- Source VM check: Agent flat list count 26, missing 0, unhandled 0, `hasPrune=true`.
- Installed CEP check: Agent flat list count 26, missing 0, `hasPrune=true`.

## Manual AE Validation Path

1. Reload TaoAtom in AE.
2. Create at least two checkpoints.
3. Send: `列出当前检查点。`
4. Expected: Agent can call `list_checkpoints`.
5. Send: `清理掉检查点 <具体 id>，只清理这个。`
6. Expected: Agent can call `prune_checkpoints` with explicit `checkpointIds`.
7. Send: `把旧的检查点清一下。`
8. Expected: Agent should not prune broadly without explicit ids; it should ask for scope or list candidates.

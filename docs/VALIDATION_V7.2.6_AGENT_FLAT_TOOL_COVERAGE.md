# V7.2.6 Agent Flat Tool Coverage

Date: 2026-06-15

## Goal

Make the compact Agent MCP surface cover the ordinary-user tasks named in the product goal:

- selected-layer editing
- missing footage / asset inspection
- natural-language project inspection before editing

## Changes

Added these implemented tools to the Agent flat list:

- `list_selected_layers`
- `selected_edit_context`
- `list_footage`
- `list_missing_footage`

The Agent flat list now exposes 25 implemented tools.

## Why

The previous 21-tool flat list was correctly compact, but it under-exposed high-frequency AE Agent capabilities:

- `把选中的三个图层加一点弹性入场` needs selection-aware context.
- `帮我检查这个项目素材缺失` needs footage/missing-footage tools.

## Automated Verification

- `node --check TaoAtom\assets\runtime-mcp-agent-flat-list.js` passed.
- Source VM check: full MCP list count 104, Agent flat list count 25, missing 0, unhandled 0.
- Installed CEP check: full MCP list count 114, Agent flat list count 25, missing 0.
- Installed CEP flat list includes:
  - `list_selected_layers`
  - `selected_edit_context`
  - `list_footage`
  - `list_missing_footage`

## Manual AE Validation Path

1. Reload TaoAtom in AE.
2. Select several layers in the active composition.
3. Send: `把选中的三个图层加一点弹性入场，然后预览给我看。`
4. Expected: Agent can call `initialize_session`, then selection/context tools before mutation.
5. Send: `帮我检查这个项目素材缺失。`
6. Expected: Agent can call `initialize_session`, then `list_missing_footage` or project/footage inspection tools.
7. Expected log evidence: `MCP tools/list returned` with `source: "agent-flat"` and `count: 25`.

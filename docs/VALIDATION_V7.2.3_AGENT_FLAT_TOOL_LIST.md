# V7.2.3 Agent Flat Tool List

Date: 2026-06-15

## Goal

Separate the ordinary Agent MCP tool surface from the DevTools/diagnostic tool wall.

The target product is an AE Agent. The model should receive a compact, competitor-style flat tool list, while diagnostic buttons and broad QA tools stay available in DevTools.

## Changes

- Added `TaoAtom/assets/runtime-mcp-agent-flat-list.js`.
- Loaded it from `TaoAtom/assets/main.js` after `runtime-mcp-tool-list.js` and before `app.js`.
- Changed `MCPServer.buildToolList()` so MCP `tools/list` prefers `window.TaoAtomBuildMcpAgentFlatToolList()` when available.
- Added runtime log evidence for `tools/list`: `MCP tools/list returned` now records source, count, and tool names.

## Agent-Facing Tools

The current Agent flat list exposes 26 implemented tools:

- `initialize_session`
- `run_extendscript`
- `revert_checkpoint`
- `list_checkpoints`
- `prune_checkpoints`
- `project_overview`
- `list_layers`
- `list_selected_layers`
- `selected_edit_context`
- `list_footage`
- `list_missing_footage`
- `get_expressions`
- `get_properties`
- `inspect_property_capabilities`
- `scan_property_tree`
- `get_keyframes`
- `search_project`
- `preview_frames`
- `create_skill`
- `edit_skill`
- `use_skill`
- `generate_image`
- `import_local_assets`
- `save_custom_panel_schema`
- `list_custom_panels`
- `open_custom_panel_slot`

## Borrowed From Competitor / Copy Version

- Borrowed the idea of a flat Agent-facing MCP list.
- Did not copy unsupported tools such as `run_computation`, `apply_computation`, `verify_visual`, `transcribe_audio`, or `create_rig` into the current main project because they are not implemented here yet.
- DevTools still keeps the full broader diagnostic surface.

## Automated Verification

- `node --check TaoAtom\app.js` passed.
- `node --check TaoAtom\assets\main.js` passed.
- `node --check TaoAtom\assets\runtime-mcp-agent-flat-list.js` passed.
- Node VM check: full MCP list count is 104, Agent flat list count is 26, and every flat-list tool exists in the full list.
- Static handler check: all 26 flat-list tools have `handleToolCall` routes in `TaoAtom/app.js`.
- Installed CEP check: `%APPDATA%\Adobe\CEP\extensions\TaoAtom（重构ing` has full MCP list count 114, Agent flat list count 26, and no missing flat-list tools.

## Manual AE Validation Path

1. Reload TaoAtom in AE.
2. Send a normal AE request from Chat.
3. Open `%APPDATA%\Adobe\CEP\extensions\TaoAtom（重构ing\.runtime-logs\latest.log`.
4. Expected: MCP `tools/list` should expose the compact Agent list rather than the full diagnostic wall.
5. Expected log evidence: `MCP tools/list returned` with `source: "agent-flat"` and `count: 26`.
6. Expected: normal natural-language requests should still start runtime/MCP flow, not `local_intent`.

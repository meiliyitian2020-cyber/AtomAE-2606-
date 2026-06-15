# V7.2.7 Provider Prompt Tool Alignment

Date: 2026-06-15

## Goal

Align Codex, Claude, and OpenCode prompts with the current Agent flat tool list.

The Agent should know when to use selection-aware tools and missing-footage tools, instead of guessing from project overview or answering without tool evidence.

## Changes

Updated:

- `TaoAtom/prompts/codex-system.md`
- `TaoAtom/prompts/claude-system.md`
- `TaoAtom/prompts/opencode-system.md`

Added guidance for:

- `list_selected_layers`
- `selected_edit_context`
- `list_footage`
- `list_missing_footage`

## Automated Verification

- Static search confirms all three provider prompts reference the selection and missing-footage tools.
- Updated prompt files were copied into `%APPDATA%\Adobe\CEP\extensions\TaoAtom（重构ing\prompts`.
- `node --check TaoAtom\app.js` passed.
- `node --check TaoAtom\assets\main.js` passed.
- `node --check TaoAtom\assets\runtime-mcp-agent-flat-list.js` passed.

## Manual AE Validation Path

1. Reload TaoAtom in AE.
2. Select Codex, Claude, or OpenCode.
3. Send: `把选中的三个图层加一点弹性入场，然后预览给我看。`
4. Expected: prompt envelope should include selection-tool guidance.
5. Expected: Agent should call `initialize_session`, then selection-aware inspection before mutation.
6. Send: `帮我检查这个项目素材缺失。`
7. Expected: prompt envelope should include missing-footage guidance, and Agent should call footage/missing-footage tools when needed.

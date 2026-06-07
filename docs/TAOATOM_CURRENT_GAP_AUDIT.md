# TaoAtom Current Gap Audit

> Date: 2026-06-05
> Basis: competitor teardown and `docs/TAOATOM_AGENT_REBUILD_GUIDE.md`

## 1. Summary

TaoAtom has many useful AE inspection tools and a partial runtime/MCP implementation, but the current product shape drifted toward a diagnostic tool wall and local shortcut router.

The most serious mismatch was:

```text
Chat natural language
  -> local intent router
  -> direct bridge/tool handler
  -> instant local result
```

The target is:

```text
Chat natural language
  -> Codex / Claude / OpenCode runtime
  -> MCP tools/list and tools/call
  -> AE JSX tools
  -> logged tool result / preview / checkpoint
```

## 2. What Is Aligned

| Area | Current state | Assessment |
| --- | --- | --- |
| CEP shell | Main/settings/dashboard/custom host exist. | Mostly aligned. |
| JSX load order | Core modules and TaoAtom extensions exist. | Mostly aligned. |
| AE inspection tools | Many read-only tools exist. | Useful, but should be DevTools/MCP surface. |
| Checkpoints | Create/list/prune/revert explicit controls exist. | Mostly aligned. |
| Preview | Preview controls and evidence tools exist. | Useful; needs Agent-driven use. |
| Runtime detection | Codex/Claude/OpenCode health exists. | Aligned as non-commercial runtime health. |
| Prompt files | Codex/Claude/OpenCode prompt files exist. | Needs ongoing hardening, but aligned. |
| Commercial exclusion | No intentional paid/trial/license gate in TaoAtom. | Aligned. |

## 3. What Was Wrong

| Area | Problem | Why it is wrong |
| --- | --- | --- |
| Chat local intent router | Natural-language tasks like overview/layers/preview/checkpoint were intercepted locally. | Makes the UI look like an Agent while skipping model reasoning and MCP tool-call chain. |
| Guarded local intent router | Destructive requests were blocked before the real Agent saw them. | Prevents realistic Agent behavior and produces hardcoded guard output instead of model/tool policy. |
| One-click verification as Agent proof | Verification suite proves buttons and guards, not full model autonomy. | Useful for QA, but not proof that the Agent can operate AE. |
| Tool surface size | Many low-level buttons are visible as product capability. | Competitor uses tools as Agent-facing MCP capabilities, not ordinary-user UI. |
| Acceptance focus | A lot of checks validate wiring/counts. | Need end-to-end Agent prompts that produce tool logs and visual evidence. |

## 4. Refactor Applied In This Pass

Changed `TaoAtom/app.js`:

- Added `shouldHandleChatAsLocalCommand(task, intent)`.
- Removed early `detectGuardedAgentIntent(task)` interception from `runAgentWorkflow()`.
- Changed local Chat interception so only explicit system commands are handled locally:
  - exact `一键验收`
  - exact `完整验收`
  - exact `自动验收`
  - exact `agent verification`
  - exact `agent self test`
  - exact `run verification`
  - exact route-history commands
  - slash-prefixed developer commands
- Ordinary natural-language AE requests now continue into runtime flow.

Expected behavior after restart/reload:

- “项目概览” should start the selected runtime and MCP flow, not instantly return a local route card.
- “列出图层” should start runtime and allow the model to call `initialize_session` / `list_layers`.
- “删除图层” should reach the real Agent; prompt/tool schema should make it ask for scope or use safe explicit operations rather than local fake-blocking.
- `一键验收` remains an explicit diagnostic command.

Runtime parameter change:

- Codex `exec` sandbox changed from `workspace-write` to `danger-full-access`.
- Reason: competitor Agent runtime is allowed to operate through local MCP/AE tooling; TaoAtom safety should come from prompt rules, MCP tool contracts, checkpoints, preview evidence, and explicit destructive-operation ids rather than blocking the runtime sandbox from reaching the intended local tool chain.

## 5. Remaining Refactor Items

| Priority | Work |
| --- | --- |
| P0 | Prove Codex runtime can call TaoAtom MCP tools end-to-end from Chat. |
| P0 | Render actual runtime tool events in Chat, not only final text. |
| P0 | Ensure `initialize_session` is the first tool call for AE tasks. |
| P0 | Ensure visual mutation prompts create checkpoint, run ExtendScript, and preview frames. |
| P1 | Move most tool buttons under DevTools-only visual hierarchy. |
| P1 | Rework acceptance from button coverage to Agent prompt acceptance. |
| P1 | Add explicit Agent transcript export containing model events and MCP calls. |
| P2 | Custom panel generation. |
| P2 | Skills persistence and injection. |
| P2 | Optional image/audio tools. |

## 6. Next Validation

Manual AE validation path:

1. Reopen AE or reload the TaoAtom panel.
2. Choose Codex / Claude / OpenCode.
3. In Chat, type: `帮我看一下当前 AE 工程，告诉我当前合成里有哪些主要图层。`
4. Expected: runtime starts; logs show MCP server; Agent should call `initialize_session` and likely `list_layers`.
5. It should not show `Mode: local_intent` for this normal request.

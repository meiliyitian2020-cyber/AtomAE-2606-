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

2026-06-15 log-backed runtime follow-up:

- Evidence source: `%APPDATA%\Adobe\CEP\extensions\TaoAtom（重构ing\.runtime-logs\latest.log` and `run-1781492207191.log`.
- Good evidence: the newer workflow chain reached real `run_computation`, `apply_computation`, `preview_frames`, checkpoint, and custom panel tool calls. This proves the Agent path is real work, not a hardcoded success card.
- Bad evidence: the older `run_extendscript`-only computation path stalled for about 200s and failed to recover cleanly. Complex computation should stay outside ExtendScript and be applied through guarded AE mutation tools.
- Bad evidence: stall retry previously cleared runtime resume context in the current project. That made recovery more likely to restart without established Agent facts.
- Applied fix: `stallRetryPreservesSession` now defaults to true, stall retry preserves `resumeSessionId` when possible, and the retry prompt receives a compact `<retry_context>` with failure reason, runtime session id, and latest checkpoint id.
- Applied fix: cached runtime health validation no longer writes full app state on every send-path cache hit; gate check persistence now skips no-op writes.

2026-06-15 Agent tool surface follow-up:

- Applied fix: MCP `tools/list` now prefers a compact Agent flat list when `TaoAtomBuildMcpAgentFlatToolList()` is loaded.
- The Agent flat list currently exposes 26 implemented tools, down from the full diagnostic list.
- Unsupported copy-version tools such as `run_computation`, `apply_computation`, `verify_visual`, `transcribe_audio`, and `create_rig` are intentionally not exposed until they exist in the main project.
- Validation details: `docs/VALIDATION_V7.2.3_AGENT_FLAT_TOOL_LIST.md`.

2026-06-15 Agent evidence gate follow-up:

- Applied fix: evidence analysis now reads both runtime `toolName` and MCP trace `name`.
- Applied fix: AE-specific runs are not considered verified when the first observed tool is not `initialize_session`.
- Applied fix: tool/runtime errors and invalid preview-before-mutation ordering now force `needs_verification`.
- Validation details: `docs/VALIDATION_V7.2.4_AGENT_EVIDENCE_ORDER_GATE.md`.

2026-06-15 AE lightweight routing follow-up:

- Applied fix: AE-specific natural-language detection now covers selected layers, missing footage/assets, masks, mattes, parenting, text, shapes, keyframes, effects, preview, render queue, checkpoints, and project/composition/layer concepts.
- Applied fix: mutation detection now covers common ordinary-user edit phrases such as make/build, adjust, set, place, restore, and Chinese equivalents.
- Purpose: ordinary AE requests should enter full runtime + MCP flow instead of lightweight chat.
- Validation details: `docs/VALIDATION_V7.2.5_AE_LIGHTWEIGHT_ROUTING.md`.

2026-06-15 Agent flat tool coverage follow-up:

- Applied fix: Agent flat list now includes `list_selected_layers`, `selected_edit_context`, `list_footage`, and `list_missing_footage`.
- Purpose: selected-layer edits and missing-footage checks should be reachable from normal natural-language Agent requests.
- Agent flat list count is now 26 implemented tools.
- Validation details: `docs/VALIDATION_V7.2.6_AGENT_FLAT_TOOL_COVERAGE.md`.

2026-06-15 Provider prompt alignment follow-up:

- Applied fix: Codex, Claude, and OpenCode prompts now explicitly tell the Agent when to use selected-layer and missing-footage tools.
- Purpose: the newly exposed Agent flat-list tools should be selected by the runtime from natural language.
- Validation details: `docs/VALIDATION_V7.2.7_PROVIDER_PROMPT_TOOL_ALIGNMENT.md`.

2026-06-15 Tool trace save-performance follow-up:

- Applied fix: tool call start cards no longer force immediate full app-state persistence.
- Tool result/error cards still persist durable evidence.
- Purpose: reduce UI stalls during tool-heavy Agent runs while preserving final audit evidence.
- Validation details: `docs/VALIDATION_V7.2.8_TOOL_TRACE_SAVE_PERFORMANCE.md`.

2026-06-15 Agent checkpoint prune follow-up:

- Applied fix: the Agent flat list now exposes `prune_checkpoints`.
- Applied fix: Codex, Claude, and OpenCode prompt envelopes now state that checkpoint pruning must use explicit checkpoint ids.
- Purpose: ordinary natural-language cleanup requests can be handled by the Agent, while vague destructive cleanup remains blocked by tool contract and prompt policy.
- Validation details: `docs/VALIDATION_V7.2.9_AGENT_CHECKPOINT_PRUNE_TOOL.md`.

2026-06-15 Agent evidence export follow-up:

- Applied fix: every Agent run now writes a standalone `agent_run_evidence.json` artifact after evidence analysis.
- The exported evidence includes provider/model identity, session id, original task, tool order, first tool, issues, checkpoint flags, and preview flags.
- Purpose: acceptance can compare a natural-language prompt against machine-readable execution evidence instead of trusting a fast final chat message.
- Validation details: `docs/VALIDATION_V7.2.10_AGENT_EVIDENCE_EXPORT.md`.

2026-06-15 Agent transcript/evidence link follow-up:

- Applied fix: `agentTranscript` now preserves `evidencePath`.
- Applied fix: after evidence export, TaoAtom appends an `agent_evidence_exported` transcript event and re-exports the transcript.
- Purpose: the transcript is now a self-contained audit entry that points to the evidence file created by the same Agent run.
- Validation details: `docs/VALIDATION_V7.2.11_AGENT_TRANSCRIPT_EVIDENCE_LINK.md`.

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

# Validation Batch V7.2.11

Date: 2026-06-15

This batch contains 10 manual AE validation points for the Agent-chain refactor from V7.2.2 through V7.2.11.

## Scope

The focus of this batch is not adding more ordinary user-facing buttons. It verifies that TaoAtom is moving toward the target Agent chain:

Chat UI -> prompt envelope -> real runtime adapter -> compact MCP tool list -> AE bridge/checkpoint/preview -> transcript/evidence output.

## Manual Validation Points

1. Runtime stall retry keeps context
   - Path: TaoAtom panel > Settings/Runtime > choose a real provider > send an AE Agent request that may take long enough to retry.
   - Expected: if a stall retry happens, the run preserves runtime session context and logs retry context instead of silently starting from empty state.
   - Detail: `docs/VALIDATION_V7.2.2_AGENT_RUNTIME_RETRY_PERF.md`

2. Agent sees a compact flat MCP tool list
   - Path: TaoAtom panel > Chat > send an AE Agent request, then inspect runtime logs or transcript tool list events.
   - Expected: Agent-facing tool list is compact and uses the flat Agent list, not the full diagnostic Tools list.
   - Detail: `docs/VALIDATION_V7.2.3_AGENT_FLAT_TOOL_LIST.md`

3. Evidence gate rejects invalid tool order
   - Path: TaoAtom panel > Chat > send an AE-specific request.
   - Expected: evidence marks the run `verified` only when the run starts with `initialize_session` and has valid tool order; otherwise it becomes `needs_verification`.
   - Detail: `docs/VALIDATION_V7.2.4_AGENT_EVIDENCE_ORDER_GATE.md`

4. Natural AE requests route to Agent instead of lightweight chat
   - Path: TaoAtom panel > Chat > send a natural request such as `帮我检查当前合成里选中的图层有没有素材缺失，并给我一个预览。`
   - Expected: request enters full runtime/MCP flow, not local intent or instant fake completion.
   - Detail: `docs/VALIDATION_V7.2.5_AE_LIGHTWEIGHT_ROUTING.md`

5. Selected-layer and missing-footage tools are Agent-accessible
   - Path: In AE, select several layers > TaoAtom panel > Chat > ask `帮我看看我选中的这些图层和缺失素材情况。`
   - Expected: transcript/logs show selected-layer and/or missing-footage tools are available and can be called by the Agent.
   - Detail: `docs/VALIDATION_V7.2.6_AGENT_FLAT_TOOL_COVERAGE.md`

6. Provider prompts align with exposed tools
   - Path: Try the same selected-layer/missing-footage request with Codex, Claude, and OpenCode if configured.
   - Expected: each provider receives prompt guidance that encourages the correct AE tools instead of hallucinating unsupported operations.
   - Detail: `docs/VALIDATION_V7.2.7_PROVIDER_PROMPT_TOOL_ALIGNMENT.md`

7. Tool trace no longer freezes UI on every call start
   - Path: TaoAtom panel > Chat > send a request that calls several tools.
   - Expected: call-start cards may appear, but the UI should not perform a heavy full-state save for every call-start trace. Result/error cards remain persisted.
   - Detail: `docs/VALIDATION_V7.2.8_TOOL_TRACE_SAVE_PERFORMANCE.md`

8. Checkpoint prune is explicit-id only
   - Path: TaoAtom panel > Chat > ask to list checkpoints, then ask to clean one specific checkpoint id.
   - Expected: Agent can call `prune_checkpoints` only with explicit ids. Vague cleanup requests should not delete checkpoints.
   - Detail: `docs/VALIDATION_V7.2.9_AGENT_CHECKPOINT_PRUNE_TOOL.md`

9. Agent run exports standalone evidence JSON
   - Path: TaoAtom panel > Chat > send any AE Agent request > inspect output/log area.
   - Expected: output shows `Agent evidence:` followed by a JSON path. The JSON includes tool order, first tool, issues, checkpoint and preview flags.
   - Detail: `docs/VALIDATION_V7.2.10_AGENT_EVIDENCE_EXPORT.md`

10. Transcript links back to evidence file
    - Path: After point 9, open the exported `agent_run_transcript.json`.
    - Expected: `transcript.evidencePath` points to the same evidence JSON file and `transcript.events` contains `agent_evidence_exported`.
    - Detail: `docs/VALIDATION_V7.2.11_AGENT_TRANSCRIPT_EVIDENCE_LINK.md`

## Automated Verification Already Completed

- `node --check TaoAtom\app.js`
- `node --check TaoAtom\assets\main.js`
- `node --check TaoAtom\assets\runtime-mcp-agent-flat-list.js`
- Installed CEP `app.js` syntax check
- Installed CEP flat-list syntax check
- Source Agent flat list: 26 tools, 0 missing, 0 duplicates
- Installed CEP Agent flat list: 26 tools, 0 missing

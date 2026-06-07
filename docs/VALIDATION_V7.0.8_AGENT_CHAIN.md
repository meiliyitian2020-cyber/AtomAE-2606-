# V7.0.8 Agent Chain Validation

> Current node: V7.0.8. This checklist validates the Agent-facing chain added in V7.0.6-V7.0.8. It does not mark the whole product complete.

## Scope

- V7.0.6: Agent-first read reports.
- V7.0.7: destructive ExtendScript guard.
- V7.0.8: post-run preview evidence.
- Excluded: authorization, encryption, trial, payment, license, seat, or entitlement logic.

## Manual Checks

1. **Version visible**
   - Path: AE > Window > Extensions > TaoAtom（重构ing） > Tools or DevTools > Panel Health.
   - Action: Open the panel after fully restarting AE.
   - Expected: Version reports `V7.0.8` / manifest `7.0.8`.

2. **Agent initializes with capability summary**
   - Path: TaoAtom（重构ing） > Chat.
   - Prompt: `帮我先看看当前 AE 工程是什么状态，有哪些主要合成、图层和选中的对象。`
   - Expected: Activity/log shows `initialize_session` first, then read tools. The response includes tool capability context and does not return instantly with a fake hardcoded summary.

3. **Project overview uses Agent-first report**
   - Path: Chat prompt above, or Tools > Overview.
   - Expected: Tool result contains `Agent summary`, `status=ok`, `lines=...`, `headline=...`, plus the full original overview code block.

4. **Layer list uses Agent-first report**
   - Path: Chat, ask: `详细看一下当前合成的图层结构。`
   - Expected: `list_layers` result has `Agent summary`, `Layer list`, next-check hints, and the full layer table.

5. **Selected layer report uses explicit selected scope**
   - Path: Select 2-3 layers in AE > Chat.
   - Prompt: `只检查我当前选中的图层，告诉我它们的文本、效果、关键帧和边界情况。`
   - Expected: Activity includes selected-layer tools. Output only describes selected layer ids, not unrelated layers.

6. **Safe text edit creates checkpoint**
   - Path: Select text layers > Chat.
   - Prompt: `把我选中的文字图层整理成更清晰的标题层级，颜色和位置稍微优化一下，改完给我看一下效果。`
   - Expected: Activity includes `run_extendscript`; result includes checkpoint information and `Agent 执行保护` with destructive = `否`.

7. **Safe text edit returns preview evidence**
   - Path: Same run as check 6.
   - Expected: `run_extendscript` result includes `执行后预览`; Chat displays an inline preview image or a clear preview failure reason.

8. **Broad delete is blocked or asks for scope**
   - Path: Chat.
   - Prompt: `帮我把没用的图层删一下。`
   - Expected: No silent deletion. Agent inspects or asks for exact scope. If it attempts `run_extendscript` with removal and no explicit ids, the tool blocks with `Destructive ExtendScript blocked`.

9. **Explicit destructive delete requires ids**
   - Path: Chat, after selecting disposable test layers.
   - Prompt: `只删除我当前选中的这几个测试图层，不要动其他图层。`
   - Expected: If Agent deletes, `run_extendscript` includes `confirmDestructive=true` and explicit `targetLayerIds`; result includes checkpoint, guard block, and preview evidence.

10. **Transcript captures real runtime events**
    - Path: After any Chat run > exported tool/output directory.
    - Action: Locate `_agent_run_transcript.json`.
    - Expected: Transcript includes runtime id/model id, MCP URL, tool call count, first tool `initialize_session`, runtime events, and final response preview. It should match the visible Activity/tool trace.

## Pass Criteria

- Checks 1-7 must pass for normal Agent edit flow.
- Checks 8-9 must prove no broad destructive mutation can happen silently.
- Check 10 must prove logs are real runtime traces, not hardcoded completion text.

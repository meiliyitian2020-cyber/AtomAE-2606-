# V7.1.0 Runtime Events And Asset Import Validation

> Current node: V7.1.0. This checklist validates unified runtime transcript events and explicit local asset import.

## Manual Checks

1. **Version visible**
   - Path: AE > TaoAtom（重构ing）主面板 > DevTools > Panel Health.
   - Expected: Version reports `V7.1.0` / manifest `7.1.0`.

2. **Codex unified events**
   - Path: Main panel > select Codex > Chat.
   - Prompt: `帮我看一下当前工程里有哪些主要合成和图层，并告诉我当前选中了什么。`
   - Expected: `_agent_run_transcript.json` contains `runtime_tool_call_started`, `runtime_tool_call_completed`, and `runtime_message`.

3. **Claude unified events**
   - Path: Main panel > select Claude > Chat.
   - Prompt: Same as check 2.
   - Expected: Transcript uses the same unified event names, even if raw Claude events differ.

4. **OpenCode unified events**
   - Path: Main panel > select OpenCode > Chat.
   - Prompt: Same as check 2.
   - Expected: Transcript uses the same unified event names, even if raw OpenCode events differ.

5. **Transcript summary counts**
   - Path: After any Agent run > Chat transcript notice.
   - Expected: Visible summary includes unified tool start, unified tool complete, unified final message, and unified error counts.

6. **Transcript JSON counts**
   - Path: Open exported `_agent_run_transcript.json`.
   - Expected: Top-level `unifiedRuntimeEventCounts` exists and matches visible summary counts.

7. **Local image import**
   - Path: Chat, with an explicit local image path.
   - Prompt: `把这个本地图片素材导入到 AE 工程的 TaoAtom 文件夹里：C:\path\to\image.png`
   - Expected: Agent calls `import_local_assets`; AE Project panel contains the imported image under `TaoAtom`.

8. **Local audio import**
   - Path: Chat, with an explicit local audio path.
   - Prompt: `把这个本地音频导入到 AE 工程里，放到 TaoAtom 文件夹：C:\path\to\audio.wav`
   - Expected: Agent calls `import_local_assets`; AE Project panel contains the imported audio item.

9. **Missing path import error**
   - Path: Chat.
   - Prompt: `导入这个不存在的素材：C:\not-real\missing.png`
   - Expected: `import_local_assets` returns a clear failed item/error and does not claim success.

10. **Route map classification**
    - Path: DevTools > Route Write Guard or Route Tools.
    - Expected: `import_local_assets` appears as a write-guarded tool, not a read-only tool.

## Pass Criteria

- Unified event names are consistent across all three runtimes.
- Asset import requires explicit local paths.
- Missing files report failure clearly.
- No authorization/trial/payment/license/seat logic appears.

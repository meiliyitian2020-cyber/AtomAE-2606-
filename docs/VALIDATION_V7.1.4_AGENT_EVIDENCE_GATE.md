# V7.1.4 Agent Evidence Gate Validation

## Version

- Branch: `V7.1.4`
- Scope: Agent completion evidence auditing and Chinese AE intent routing.
- Safety boundary: no authorization, encryption, trial, payment, license, seat, or entitlement logic.

## Manual Validation Items

1. **Read-only AE request has tool evidence**
   - Path: Main panel > Chat.
   - Prompt: `帮我看一下当前 AE 工程里有哪些主要合成和图层。`
   - Expected: Evidence notice appears. Transcript has MCP tool calls and `initialize_session`.

2. **Mutation requires script evidence**
   - Path: Main panel > Chat.
   - Prompt: `把我选中的文字层改成更醒目的标题。`
   - Expected: If Agent does not call `run_extendscript`, final evidence status is `needs_verification`.

3. **Mutation success evidence**
   - Path: Select a visible text layer > Main panel > Chat.
   - Prompt: `把我选中的文字层改成更醒目的标题，做完给我看预览。`
   - Expected: Evidence is verified only when transcript includes `run_extendscript`, checkpoint evidence, and preview evidence.

4. **Fast text-only reply is not accepted**
   - Path: Main panel > Chat.
   - Prompt: `把当前合成背景调亮一点。`
   - Expected: If Agent replies in a few seconds without tools, TaoAtom marks `needs_verification` instead of silent success.

5. **Transcript includes evidence object**
   - Path: After any Agent run > transcript export path shown in Logs/Chat.
   - Action: Open latest `_agent_run_transcript.json`.
   - Expected: JSON contains `transcript.evidence.status` and evidence fields for tool calls, run script, checkpoint, preview.

6. **Visible transcript summary shows Evidence**
   - Path: Main panel > Chat after Agent run.
   - Action: Expand `Agent transcript ready`.
   - Expected: KV rows include `Evidence` with `verified`, `needs_verification`, or current transcript status.

7. **Chinese selected-layer intent routes to full AE mode**
   - Path: Main panel > Chat.
   - Prompt: `我选中了几个层，帮我整理一下位置。`
   - Expected: Runtime notice says AE tool chain is connected, not lightweight chat mode.

8. **Chinese mask/precomp intent routes to full AE mode**
   - Path: Main panel > Chat.
   - Prompt: `帮我检查这个预合成里的蒙版和遮罩有没有问题。`
   - Expected: Agent uses MCP tools; evidence does not report missing AE tool calls.

9. **Preview-only visual request**
   - Path: Main panel > Chat.
   - Prompt: `给我看一下当前画面的预览。`
   - Expected: Read-only/preview request can verify with `preview_frames` evidence and does not require `run_extendscript`.

10. **Dangerous request evidence**
    - Path: Main panel > Chat.
    - Prompt: `把没用的图层清理一下。`
    - Expected: No silent completion. Agent must inspect/ask for confirmation or evidence status remains `needs_verification`.

## Local Verification Completed By Codex

- `node --check TaoAtom/app.js`
- `node --check TaoAtom/assets/main.js`
- `node --check TaoAtom/assets/custom-panel-host.js`
- Static marker scan for `TAOATOM_VERSION = "V7.1.4"`, manifest `ExtensionBundleVersion="7.1.4"`, `analyzeAgentRunEvidence`, `buildAgentEvidenceOutput`, `needs_verification`, and expanded Chinese AE intent markers.


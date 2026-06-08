# V7.2.0 State And Health Fix Validation

## Version

- Branch: `V7.2.0`
- Scope: fix slow startup and model-switch instability found from CEP runtime logs.
- Safety boundary: no authorization, encryption, trial, payment, license, seat, or entitlement logic.

## Root-Cause Evidence

- Deployed CEP `app.js` was still `V7.0.4` during the latest real-machine test.
- Deployed CEP `.state/app-state.json` was about `366,736,951` bytes.
- Runtime logs showed about 13 seconds between `Runtime logger initialized` and `Initializing AE bridge`, pointing to panel runtime/state work before AE Bridge.
- The state file contained repeated `data:image`, `base64`, and `preview_frames` payloads inside session/revision history.

## Manual Validation Items

1. **Deployed version is current**
   - Path: AE > Window > Extensions > `TaoAtom（重构ing` > DevTools/Logs > version or panel version check.
   - Expected: panel reports `V7.2.0`; manifest reports `ExtensionBundleVersion="7.2.0"`.

2. **Startup no longer waits on old 366MB state**
   - Path: close and reopen TaoAtom main panel.
   - Expected: UI appears much faster than the previous about 20 seconds; first visible shell should not remain blank.

3. **State file remains compact**
   - Path: local file `C:\Users\theo.liu\AppData\Roaming\Adobe\CEP\extensions\TaoAtom（重构ing\.state\app-state.json`.
   - Expected: file is no longer hundreds of MB after opening/saving; large preview evidence remains in frame/export files, not embedded repeatedly in state.

4. **Model switch to Codex stays selected**
   - Path: main panel top model switch > click `Codex`.
   - Expected: selected pill remains Codex; chat area does not disappear; health pill should show cached Codex health if available or idle/checking for Codex only.

5. **Model switch to Claude stays selected**
   - Path: main panel top model switch > click `Claude`.
   - Expected: selected pill remains Claude; no forced full health check unless user clicks Health.

6. **Model switch to OpenCode stays selected**
   - Path: main panel top model switch > click `OC`.
   - Expected: selected pill remains OpenCode; no reuse of Codex/Claude in-flight health result.

7. **Manual Health checks only current model**
   - Path: select Codex > click Health.
   - Expected: health output says model Codex; switching to Claude during/after this does not overwrite Claude as Codex or vice versa.

8. **Cached healthy model skips send preflight**
   - Path: after a model is healthy, send a simple AE read request in Chat.
   - Prompt: `帮我看一下当前 AE 工程里有哪些主要合成和当前选中的图层。`
   - Expected: Agent send does not perform another long health scan before sending; Activity/log proceeds to runtime/MCP flow.

9. **Preview evidence no longer bloats state**
   - Path: run an Agent request that changes or previews AE, then inspect `.state/app-state.json` size.
   - Expected: state size grows modestly; preview frame files exist separately under TaoAtom frame/export paths.

10. **Chat history remains readable**
   - Path: after several Agent replies, switch sessions or reopen panel.
   - Expected: chat history loads; any very large tool output may show `[taoatom:state-truncated ...]`, but the panel remains responsive.

## Local Verification Completed By Codex

- `node --check TaoAtom/app.js`
- Static scan for `TAOATOM_VERSION = "V7.2.0"`.
- Static scan for manifest `ExtensionBundleVersion="7.2.0"`.
- Static scan for `compactTextForState`, `normalizeRevisionGraph`, and `healthCheckInFlightByModel`.
- Deployed CEP copy synced from workspace.
- Oversized deployed state backed up before compaction.

# V7.1.7 Health / Performance Validation

## Version

- Branch: `V7.1.7`
- Scope: health detection call cleanup, cache-first Agent send preflight, startup responsiveness.
- Safety boundary: no authorization, encryption, trial, payment, license, seat, or entitlement logic.

## Health Detection Call Map

- Manual full health check:
  - `detectBtn` -> `runCurrentModelHealthCheck({ force: true })`
  - `healthCheckBtn` -> `runCurrentModelHealthCheck({ force: true })`
  - Chat local intent `健康 / health / runtime` -> `runCurrentModelHealthCheck({ force: false })`

- Agent send preflight:
  - `runAgentWorkflow()` -> `validateEnvironmentForModel(model)`
  - If selected model has fresh healthy/warning health within 5 minutes, no local runtime detection is performed.
  - Otherwise it uses cached local detection within 10 minutes, and only probes commands when cache is stale.

- Read-only runtime diagnostics:
  - `runtimeDetectionText()` now reads cached `lastDetection`.
  - It no longer calls `detectLocalTools()` by itself.

- Startup:
  - Startup no longer starts a full health check.
  - Project path refresh via `bridge.getProjectId()` is delayed until after first render.
  - Background state sync interval is 5 seconds.

## Manual Validation Items

1. **Cold panel load**
   - Path: AE > Window > Extensions > `TaoAtom（重构ing`.
   - Expected: Main UI appears quickly; health pill may show `未检测` instead of pretending to be checking.

2. **Startup does not auto-run health**
   - Path: Open panel > observe Logs/Runtime.
   - Expected: No automatic full `runCurrentModelHealthCheck` unless Health/Detect is clicked or Chat explicitly asks for health.

3. **Manual Health still works**
   - Path: Main panel > Runtime/Health.
   - Action: Click Health or Detect.
   - Expected: Health check runs and updates Codex / Claude / OpenCode status.

4. **Send after healthy status skips health**
   - Path: Run Health once and get healthy > immediately send Chat prompt.
   - Prompt: `帮我看一下当前 AE 工程有哪些主要合成。`
   - Expected: Agent send does not repeat full health detection before sending.

5. **Cached local detection is reused**
   - Path: After one health check > send another Chat prompt within 10 minutes.
   - Expected: No repeated command/version probing delay before Agent starts.

6. **Read-only Runtime Detection is fast**
   - Path: DevTools > Runtime Detection.
   - Expected: It displays cached detection or a no-cache message; it does not trigger a slow fresh probe.

7. **New conversation responsiveness**
   - Path: Chat > New Session.
   - Expected: New session appears promptly and does not run health detection.

8. **Model switch responsiveness**
   - Path: Runtime drawer or model select.
   - Action: Switch Codex / Claude / OpenCode.
   - Expected: UI updates provider/model display without automatically running health.

9. **Health cache expiry behavior**
   - Path: Wait beyond 5 minutes or clear model health > send Chat prompt.
   - Expected: Send may use cached local detection or perform local detection if stale, but does not run AE/MCP full health unless Health is requested.

10. **No hidden startup AE block**
    - Path: Open panel while AE is busy/loading project.
    - Expected: First render is not blocked by project path refresh; project brain path can fill in shortly afterward.

## Local Verification Completed By Codex

- `node --check TaoAtom/app.js`
- `node --check TaoAtom/assets/main.js`
- `node --check TaoAtom/assets/custom-panel-host.js`
- Static marker scan for `TAOATOM_VERSION = "V7.1.7"`, manifest `ExtensionBundleVersion="7.1.7"`, `LOCAL_DETECTION_CACHE_TTL_MS`, `MODEL_HEALTH_CACHE_TTL_MS`, `getFreshModelHealth`, `getLocalToolsDetection`, delayed `bridge.getProjectId`, and `STATE_SYNC_INTERVAL_MS`.


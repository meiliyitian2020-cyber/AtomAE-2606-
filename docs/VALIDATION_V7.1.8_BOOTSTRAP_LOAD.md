# V7.1.8 Bootstrap Load Validation

## Version

- Branch: `V7.1.8`
- Scope: reduce blank-panel startup caused by large `app.js` parse/execute.
- Safety boundary: no authorization, encryption, trial, payment, license, seat, or entitlement logic.

## What Changed

- `assets/main.js` renders the panel shell first.
- `assets/settings.js` renders the settings shell first.
- Both files defer `../app.js` loading through `requestIdleCallback` when available, otherwise next-frame timeout.
- Runtime loading state is exposed through `data-runtime-state`.
- Duplicate runtime injection is guarded by `window.__TAOATOM_APP_LOADING__`.
- Health pill starts as `未检测` instead of `检测中`.

## Manual Validation Items

1. **Main panel first paint**
   - Path: AE > Window > Extensions > `TaoAtom（重构ing`.
   - Expected: Topbar, Chat input, session bar, and shell UI appear before full runtime work finishes.

2. **Runtime loading state**
   - Path: Open main panel > observe status pill.
   - Expected: Status can briefly show `Loading runtime`, then returns to normal after `app.js` loads.

3. **No startup health implication**
   - Path: Open main panel.
   - Expected: Health pill starts as `未检测` or cached status, not automatic `检测中`.

4. **Runtime ready after defer**
   - Path: Open main panel > wait briefly.
   - Expected: Chat buttons, model selector, session controls, and DevTools controls become functional.

5. **Settings panel first paint**
   - Path: Open TaoAtom settings panel.
   - Expected: Settings tabs and shell appear before full runtime hydration.

6. **No duplicate runtime injection**
   - Path: Open/close panel or switch focus repeatedly.
   - Expected: No duplicate event handlers or duplicate messages from one click.

7. **Send button after runtime ready**
   - Path: Main panel > Chat.
   - Prompt: `帮我看一下当前 AE 工程有哪些主要合成。`
   - Expected: Agent flow still starts normally after runtime is ready.

8. **Health button after runtime ready**
   - Path: Main panel > Health.
   - Expected: Manual health check still runs when clicked.

9. **Syntax regression**
   - Path: Open DevTools/logs or observe panel.
   - Expected: No blank panel caused by JavaScript syntax error.

10. **Version and manifest**
    - Path: DevTools/Logs or static manifest.
    - Expected: Panel version is `V7.1.8`; manifest is `ExtensionBundleVersion="7.1.8"`.

## Local Verification Completed By Codex

- `node --check TaoAtom/app.js`
- `node --check TaoAtom/assets/main.js`
- `node --check TaoAtom/assets/settings.js`
- `node --check TaoAtom/assets/custom-panel-host.js`
- Static marker scan for `TAOATOM_VERSION = "V7.1.8"`, manifest `ExtensionBundleVersion="7.1.8"`, `scheduleAppScriptLoad`, `requestIdleCallback`, `data-runtime-state`, `__TAOATOM_APP_LOADING__`, `is-idle`, and `未检测`.


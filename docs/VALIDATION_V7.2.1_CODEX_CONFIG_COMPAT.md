# V7.2.1 Codex Config Compatibility Validation

## Version

- Branch: `V7.2.1`
- Scope: fix Codex send failure caused by incompatible user `config.toml`.
- Safety boundary: no authorization, encryption, trial, payment, license, seat, or entitlement logic.

## Root-Cause Evidence

- Real-machine error: `Error loading config.toml: unknown variant default, expected fast or flex in service_tier`.
- Codex health still passed because health only checks command availability, CEP -> AE, and MCP.
- User config path: `C:\Users\theo.liu\.codex\config.toml`.
- Current config contains `service_tier = "default"`.

## Fix

- TaoAtom does not edit the user's global `.codex\config.toml`.
- For Codex Agent runs, TaoAtom creates `codex-home` inside the per-run session directory.
- TaoAtom copies `auth.json`, `.codex-global-state.json`, `models_cache.json`, `version.json`, and sanitized `config.toml`.
- The sanitized config only removes the incompatible `service_tier = "default"` line.
- Runtime env/API settings are still inherited/injected through the normal TaoAtom runtime provider flow.

## Manual Validation Items

1. **Version is deployed**
   - Path: AE > Window > Extensions > `TaoAtom（重构ing` > DevTools/Logs > version check.
   - Expected: panel reports `V7.2.1`; manifest reports `ExtensionBundleVersion="7.2.1"`.

2. **Codex health remains healthy**
   - Path: select Codex > click Health.
   - Expected: model Codex, status healthy, local command OK, CEP -> AE OK, MCP OK.

3. **Codex send no longer fails on config.toml**
   - Path: select Codex > Chat.
   - Prompt: `帮我看一下当前 AE 工程里有哪些主要合成和当前选中的图层。`
   - Expected: no `unknown variant default` error; runtime proceeds to Codex launch / MCP flow.

4. **Managed Codex home is logged**
   - Path: TaoAtom runtime log latest file under deployed `.runtime-logs`.
   - Expected: log contains `Managed Codex home prepared` and a session-local `codex-home` path.

5. **Global Codex config is untouched**
   - Path: `C:\Users\theo.liu\.codex\config.toml`.
   - Expected: TaoAtom did not rewrite the user's original file.

6. **Session copy is sanitized**
   - Path: latest TaoAtom `.sessions\<run>\codex-home\config.toml`.
   - Expected: no active `service_tier = "default"` line.

7. **Codex login still works**
   - Path: same Codex Agent run.
   - Expected: if account/API is valid, Codex reaches model output/tool calls rather than login/config parse failure.

8. **Runtime provider env still applies**
   - Path: Runtime drawer > Codex base URL/API key mask, then send with Codex.
   - Expected: TaoAtom still injects configured `OPENAI_BASE_URL` / `OPENAI_API_KEY` / `CODEX_BASE_URL` / `CODEX_API_KEY` into the process environment.

9. **Switching back to Claude still works**
   - Path: switch model to Claude > send a simple read request.
   - Expected: Claude path is unaffected by Codex managed home.

10. **Switching to OpenCode still works**
   - Path: switch model to OC > send a simple read request.
   - Expected: OpenCode path is unaffected by Codex managed home.

## Local Verification Completed By Codex

- `node --check TaoAtom/app.js`
- Static scan for `sanitizeCodexConfigToml`, `prepareManagedCodexHome`, `Managed Codex home prepared`, and `CODEX_HOME`.
- Sanitized config test: active `service_tier="default"` is removed in managed copy.
- `CODEX_HOME=<managed>` `codex --version` returned `codex-cli 0.118.0`.

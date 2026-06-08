# V7.1.9 App Split Phase 1 Validation

## Version

- Branch: `V7.1.9`
- Scope: first source-level split of large `app.js`.
- Safety boundary: no authorization, encryption, trial, payment, license, seat, or entitlement logic.

## Split Modules

- `assets/runtime-default-skills.js`
  - Provides `window.TaoAtomDefaultSkills`.
- `assets/runtime-agent-recipes.js`
  - Provides `window.TaoAtomBuildAeEditRecipe(kind)`.
- `assets/runtime-diagnostics-specs.js`
  - Provides `window.TaoAtomBuildDiagnosticToolSpecs(ctx)`.
- `assets/runtime-mcp-tool-list.js`
  - Provides `window.TaoAtomBuildMcpToolList()`.

## Size Baseline

- Before split work: `app.js` about `594,840` bytes / `11,854` lines.
- After V7.1.9 phase 1: `app.js` about `555,945` bytes / `11,566` lines.

## Manual Validation Items

1. **Main panel boots**
   - Path: AE > Window > Extensions > `TaoAtom（重构ing`.
   - Expected: UI appears and runtime reaches ready state.

2. **Settings panel boots**
   - Path: Open TaoAtom Settings.
   - Expected: Settings UI appears and runtime controls still hydrate.

3. **Runtime modules load before app**
   - Path: Main panel > Logs / status.
   - Expected: No runtime load failed state; no blank panel.

4. **Built-in skills still exist**
   - Path: Main panel > Context/Skills or Settings > Skills.
   - Expected: Built-in skills such as Project organizer, Text layout, Layer naming, Composition diagnostics, Render preflight are present.

5. **AE edit recipe still works**
   - Path: Main panel > Chat.
   - Prompt: `我想修改选中的文字层，请你先说明应该怎么检查目标再动手。`
   - Expected: Agent can use `get_ae_edit_recipe`; output includes text or selected-layer recipe.

6. **Run All Diagnostics still works**
   - Path: Main panel > DevTools > Run All Diagnostics.
   - Expected: Project Audit still runs; diagnostic specs are not empty.

7. **MCP tool list still complete**
   - Path: Main panel > DevTools > Route Tools or Agent route map export.
   - Expected: MCP tools list contains initialize_session, list_layers, run_extendscript, preview_frames, checkpoint tools, custom panel tools, and import/generate tools.

8. **Agent send still starts MCP**
   - Path: Main panel > Chat.
   - Prompt: `帮我看一下当前 AE 工程有哪些主要合成。`
   - Expected: Runtime starts MCP and Agent can call tools.

9. **Custom panel flow still available**
   - Path: Main panel > Chat.
   - Prompt: `给当前工程做一个简单的文字面板，保存到 custom panel slot 1。`
   - Expected: `save_custom_panel_schema` and `open_custom_panel_slot` remain available.

10. **Version and manifest**
    - Path: DevTools/Logs or static manifest.
    - Expected: Panel version is `V7.1.9`; manifest is `ExtensionBundleVersion="7.1.9"`.

## Local Verification Completed By Codex

- `node --check TaoAtom/app.js`
- `node --check TaoAtom/assets/main.js`
- `node --check TaoAtom/assets/settings.js`
- `node --check TaoAtom/assets/runtime-default-skills.js`
- `node --check TaoAtom/assets/runtime-agent-recipes.js`
- `node --check TaoAtom/assets/runtime-diagnostics-specs.js`
- `node --check TaoAtom/assets/runtime-mcp-tool-list.js`
- `node --check TaoAtom/assets/custom-panel-host.js`
- Static marker scan for `TAOATOM_VERSION = "V7.1.9"`, manifest `ExtensionBundleVersion="7.1.9"`, `TaoAtomDefaultSkills`, `TaoAtomBuildAeEditRecipe`, `TaoAtomBuildDiagnosticToolSpecs`, `TaoAtomBuildMcpToolList`, and runtime module load order.


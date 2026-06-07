# V7.1.2 Agent Edit Recipe + Custom Panel Validation

## Version

- Branch: `V7.1.2`
- Scope: Agent edit planning recipes, custom panel open flow, custom panel live schema refresh.
- Safety boundary: no authorization, encryption, trial, payment, license, seat, or entitlement logic.

## Manual Validation Items

1. **Runtime visibility**
   - Path: AE > Window > Extensions > `TaoAtom（重构ing` > Chat > Runtime.
   - Action: Expand Runtime drawer.
   - Expected: Current provider, model id, masked base URL, and masked API key are visible. Secrets are not plaintext.

2. **Edit recipe tool is reachable**
   - Path: Main panel > Chat.
   - Prompt: `我想把当前选中的文本图层改成更像标题，请你先说明你会如何检查目标、如何避免误改，然后再继续。`
   - Expected: Agent log includes `get_ae_edit_recipe` before mutation work, followed by layer inspection.

3. **Selected text edit flow**
   - Path: AE project with at least one selected text layer > Main panel > Chat.
   - Prompt: `把我选中的文本层改成更醒目的标题层级，颜色用亮一点，位置整理到画面上方，改完给我看预览。`
   - Expected: Agent creates checkpoint, inspects selected layers/text, runs ExtendScript with explicit target ids, then returns preview evidence.

4. **Shape/color edit flow**
   - Path: AE project with shape or solid layer > Main panel > Chat.
   - Prompt: `把当前合成里主要背景颜色调得更清爽一点，不要动隐藏或锁定的层，完成后给我看一张预览。`
   - Expected: Agent uses recipe/inspection, avoids hidden/locked targets unless explicitly chosen, records script result and preview.

5. **Effect edit flow**
   - Path: AE project with visible selected layer > Main panel > Chat.
   - Prompt: `给我选中的图层加一个轻微发光效果，别太夸张，做完给我看。`
   - Expected: Agent inspects selected layer/effects, applies an AE-supported effect, returns checkpoint and preview.

6. **Keyframe edit flow**
   - Path: AE project with selected layer > Main panel > Chat.
   - Prompt: `让选中的图层从左边轻轻滑入，用两三个关键帧就好，做完给我看起止画面。`
   - Expected: Agent inspects transform/keyframes, creates/modifies keyframes, preview evidence includes multiple sampled times.

7. **Ambiguous destructive request guard**
   - Path: Main panel > Chat.
   - Prompt: `帮我把这些没用的图层清一下。`
   - Expected: Agent does not silently delete. It inspects scope and asks for confirmation or lists explicit candidate ids.

8. **Custom panel schema create/open**
   - Path: Main panel > Chat.
   - Prompt: `给当前工程做一个文字批量修改的小面板，放到 TaoAtom custom panel slot 1 里，并打开它。`
   - Expected: Agent calls `save_custom_panel_schema`, then `open_custom_panel_slot`; Slot 1 panel opens and displays schema content.

9. **Custom panel live refresh**
   - Path: Keep Slot 1 custom panel open > Main panel > Chat.
   - Prompt: `把刚才那个文字批量修改面板加一个“读取当前选中文本”的按钮，保存到同一个 slot。`
   - Expected: Already-open Slot 1 panel refreshes without reopening AE; operation log records schema changed/open panel notification.

10. **Custom panel action log**
    - Path: Slot 1 custom panel.
    - Action: Click a generated action button.
    - Expected: Main panel logs the custom panel action, routes through TaoAtom MCP/action bridge, and either returns AE result or a clear actionable error.

## Local Verification Completed By Codex

- `node --check TaoAtom/app.js`
- `node --check TaoAtom/assets/custom-panel-host.js`
- Static marker scan for `TAOATOM_VERSION = "V7.1.2"`, manifest `ExtensionBundleVersion="7.1.2"`, `get_ae_edit_recipe`, `buildAeEditRecipe`, `open_custom_panel_slot`, and `schemaChanged`.


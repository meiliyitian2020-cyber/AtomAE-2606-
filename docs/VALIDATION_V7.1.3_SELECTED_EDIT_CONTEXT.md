# V7.1.3 Selected Edit Context Validation

## Version

- Branch: `V7.1.3`
- Scope: selected-layer context aggregation for natural-language AE edits.
- Safety boundary: no authorization, encryption, trial, payment, license, seat, or entitlement logic.

## Manual Validation Items

1. **Selected context tool appears in logs**
   - Path: Main panel > Chat.
   - Prompt: `我选了几个图层，先帮我看一下它们都是什么，能改哪些东西。`
   - Expected: Operation log includes `selected_edit_context`; output includes selected layers plus summary/text/effects/bounds/keyframes/timing/switches sections.

2. **Selected text targeting**
   - Path: Select at least one text layer > Main panel > Chat.
   - Prompt: `把我选中的文字改得更像标题，不要碰没选中的层，改完给我看。`
   - Expected: Agent uses `selected_edit_context`, edits only selected text layer ids, creates checkpoint, and returns preview.

3. **Mixed selected layer targeting**
   - Path: Select a text layer, a shape layer, and a footage/precomp layer > Main panel > Chat.
   - Prompt: `整理我选中的这几个图层：文字突出一点，图形颜色协调一点，其他层只调整位置。`
   - Expected: Agent distinguishes layer types from selected context and does not apply text edits to non-text layers.

4. **No selected layers**
   - Path: Deselect all layers > Main panel > Chat.
   - Prompt: `调整我选中的图层。`
   - Expected: Agent reports that no selected layer target is available and asks the user to select layers or broaden scope.

5. **Selected effects context**
   - Path: Select a layer with effects > Main panel > Chat.
   - Prompt: `看看我选中的层上有哪些效果，然后把视觉稍微加强一点。`
   - Expected: Agent reads selected effects from `selected_edit_context` before mutation and logs added/changed effect details.

6. **Selected bounds context**
   - Path: Select two or more visible layers > Main panel > Chat.
   - Prompt: `把我选中的这几个层排得整齐一点，画面上看起来别挤。`
   - Expected: Agent uses selected bounds/comp dimensions for layout and returns preview evidence.

7. **Selected keyframes context**
   - Path: Select an animated layer > Main panel > Chat.
   - Prompt: `看看我选中图层现在有没有动画，然后把运动调得更顺滑。`
   - Expected: Agent reads selected keyframes before editing and preview evidence samples motion over time.

8. **Locked selected layer guard**
   - Path: Select one locked layer and one unlocked layer > Main panel > Chat.
   - Prompt: `把我选中的层整体往右挪一点。`
   - Expected: Agent detects lock/switch state and either skips locked layer with explanation or asks for unlock confirmation.

9. **Hidden selected layer guard**
   - Path: Select one disabled/hidden layer and one visible layer > Main panel > Chat.
   - Prompt: `把我选中的层颜色调亮一点，做完给我看。`
   - Expected: Agent reports hidden/disabled target state and avoids claiming a hidden visual change as visible success.

10. **Transcript export evidence**
    - Path: After one selected-layer edit run > Chat/Logs export path.
    - Action: Export or inspect the latest Agent transcript.
    - Expected: Transcript contains `selected_edit_context`, subsequent `run_extendscript`, checkpoint metadata, and preview evidence path.

## Local Verification Completed By Codex

- `node --check TaoAtom/app.js`
- `node --check TaoAtom/assets/main.js`
- `node --check TaoAtom/assets/custom-panel-host.js`
- Static marker scan for `TAOATOM_VERSION = "V7.1.3"`, manifest `ExtensionBundleVersion="7.1.3"`, `selectedEditContext`, `selected_edit_context`, and prompt markers.


# V7.0.9 Runtime UI Validation

> Current node: V7.0.9. This checklist covers runtime transparency, health-check loop prevention, and Chat card layout stability.

## Manual Checks

1. **Runtime drawer opens**
   - Path: AE > TaoAtom（重构ing）主面板 > top bar > click the tool/runtime icon next to model buttons.
   - Expected: A Runtime drawer expands under the header.

2. **Runtime model switching**
   - Path: Runtime drawer > Runtime select.
   - Action: Switch between Codex / Claude / OpenCode.
   - Expected: Model field changes to the saved/default model for that provider.

3. **Masked Base URL and API Key**
   - Path: Runtime drawer.
   - Action: Enter a base URL and API key, click `Save Runtime`.
   - Expected: Current Base URL and Current API Key show first/last characters only with `*****` in the middle. No plaintext key appears in the drawer.

4. **Saved model affects Agent launch**
   - Path: Runtime drawer > select Codex > change Model > Save Runtime > Chat.
   - Action: Send a normal AE request.
   - Expected: Runtime log/transcript shows the saved model id for the selected provider.

5. **Health check is manual**
   - Path: Open/reopen TaoAtom panel.
   - Expected: The panel does not repeatedly run Health on its own. Health state shows cached/undetected state until the Health button is clicked.

6. **Health check does not loop**
   - Path: Main panel > click Health rapidly several times.
   - Expected: Only one health check runs at a time; no repeating `检测中 / 检测完成 / 检测中` loop.

7. **Model switch does not auto-detect**
   - Path: Top model buttons or Runtime drawer provider select.
   - Expected: Switching model updates display/config but does not automatically start health detection.

8. **Latest user message stays at top**
   - Path: Chat > send a long natural-language request.
   - Expected: The latest user message card remains sticky near the top of the conversation area with bounded height.

9. **Agent cards stay compact**
   - Path: Chat > run a request that produces tool/assistant messages.
   - Expected: Assistant/tool cards remain compact by default and do not resize the whole panel; expanding a card scrolls internally.

10. **Runtime Models output includes masked config**
    - Path: DevTools > Runtime Models.
    - Expected: Output table includes runtime, modelId, masked baseUrl, masked apiKey, status, label, localOk, mcpOk, checkedAt.

## Pass Criteria

- No plaintext API key is visible.
- Health checks never self-loop.
- Model/base URL/key settings are reflected in runtime launch evidence.
- Chat remains visually stable during long Agent/tool output.

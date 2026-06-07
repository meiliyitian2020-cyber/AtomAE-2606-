# V7.1.5 Prompt Envelope Validation

## Version

- Branch: `V7.1.5`
- Scope: auditable Agent prompt envelope export.
- Safety boundary: no authorization, encryption, trial, payment, license, seat, or entitlement logic.

## Manual Validation Items

1. **Prompt envelope notice appears**
   - Path: Main panel > Chat.
   - Prompt: `帮我看一下当前工程里有哪些主要合成。`
   - Expected: Chat/log includes `Agent prompt envelope exported` with Markdown and JSON paths.

2. **Markdown envelope exists**
   - Path: Use the Markdown path from the notice.
   - Action: Open the file.
   - Expected: File contains `Agent Prompt Envelope`, version, session id, runtime, user request, system prompt, and final runtime prompt.

3. **JSON envelope exists**
   - Path: Use the JSON path from the notice.
   - Action: Open the file.
   - Expected: JSON contains `version`, `sessionId`, `agentId`, `modelId`, `systemPrompt`, `promptText`, and `userRequest`.

4. **User request is exact**
   - Path: JSON envelope.
   - Action: Compare `userRequest` with the message typed into Chat.
   - Expected: The text matches the user message and is not replaced by a canned validation prompt.

5. **System prompt wrapper is present**
   - Path: Markdown or JSON envelope.
   - Action: Search for TaoAtom runtime instructions and MCP tool rules.
   - Expected: Envelope includes the model-specific TaoAtom system prompt wrapper.

6. **Final runtime prompt includes conversation operation**
   - Path: Markdown or JSON envelope.
   - Action: Search `conversation_operation`.
   - Expected: Final runtime prompt records whether the run is a normal continuation, rewrite, or branch.

7. **Codex instructions file path is recorded**
   - Path: Run with Codex selected > prompt envelope notice.
   - Expected: Envelope records `modelInstructionsFile`; transcript summary still shows prompt envelope path.

8. **OpenCode/Claude prompt is recorded**
   - Path: Switch to OpenCode or Claude > run a read-only AE request.
   - Expected: Envelope records selected runtime/model and final prompt text for that provider.

9. **Transcript links prompt envelope**
   - Path: Expand `Agent transcript ready`.
   - Expected: KV rows include `Prompt envelope` pointing to the Markdown envelope.

10. **No secret plaintext expectation**
    - Path: Prompt envelope files.
    - Action: Search for API key or provider secret values.
    - Expected: Runtime provider secrets are not intentionally written into the prompt envelope.

## Local Verification Completed By Codex

- `node --check TaoAtom/app.js`
- `node --check TaoAtom/assets/main.js`
- `node --check TaoAtom/assets/custom-panel-host.js`
- Static marker scan for `TAOATOM_VERSION = "V7.1.5"`, manifest `ExtensionBundleVersion="7.1.5"`, `exportAgentPromptEnvelope`, `promptEnvelopePath`, `promptEnvelopeJsonPath`, and `Agent prompt envelope exported`.


# V7.1.6 Run-Scoped Evidence Validation

## Version

- Branch: `V7.1.6`
- Scope: run-scoped checkpoint evidence in Agent completion gate.
- Safety boundary: no authorization, encryption, trial, payment, license, seat, or entitlement logic.

## Manual Validation Items

1. **Old checkpoint does not count**
   - Path: Create/list a checkpoint first > then run Chat.
   - Prompt: `把当前合成背景稍微调亮一点。`
   - Expected: Evidence checkpoint passes only if this run's `run_extendscript` result created/returned a checkpoint id.

2. **Run checkpoint ids are visible**
   - Path: After a mutation Agent run > expand `Agent evidence verified` or `needs verification`.
   - Expected: Output includes `Run checkpoint ids` with the id created by the current run, or `-` if missing.

3. **Mutation without run checkpoint is blocked**
   - Path: Main panel > Chat.
   - Prompt: `把我选中的层挪到右边一点。`
   - Expected: If no current-run checkpoint appears, evidence status is `needs_verification`.

4. **Mutation with checkpoint verifies**
   - Path: Select visible layer > Main panel > Chat.
   - Prompt: `把我选中的层挪到右边一点，改完预览。`
   - Expected: Evidence can verify only with `run_extendscript`, run checkpoint id, and preview evidence.

5. **Transcript records checkpoint ids**
   - Path: Open latest `_agent_run_transcript.json`.
   - Expected: `transcript.evidence.checkpointIds` exists and reflects current-run checkpoint ids.

6. **Read-only request does not require checkpoint**
   - Path: Main panel > Chat.
   - Prompt: `帮我看看当前工程有哪些合成。`
   - Expected: Evidence does not fail only because checkpoint id is missing.

7. **Preview-only request does not require checkpoint**
   - Path: Main panel > Chat.
   - Prompt: `给我看一张当前画面的预览。`
   - Expected: Evidence can verify without checkpoint if no mutation is requested.

8. **Destructive ambiguity still guarded**
   - Path: Main panel > Chat.
   - Prompt: `清理掉没用的图层。`
   - Expected: No old checkpoint can make the run look verified; Agent must inspect/ask or evidence remains `needs_verification`.

9. **Evidence issue wording**
   - Path: Trigger any mutation run that does not create checkpoint.
   - Expected: Evidence issues include `Mutation-like request has no checkpoint evidence.`

10. **Version and manifest**
    - Path: Main panel > DevTools/Logs or transcript.
    - Expected: Version is `V7.1.6`; manifest installed in CEP is `ExtensionBundleVersion="7.1.6"`.

## Local Verification Completed By Codex

- `node --check TaoAtom/app.js`
- `node --check TaoAtom/assets/main.js`
- `node --check TaoAtom/assets/custom-panel-host.js`
- Static marker scan for `TAOATOM_VERSION = "V7.1.6"`, manifest `ExtensionBundleVersion="7.1.6"`, `checkpointIds`, `Run checkpoint ids`, and `hasCheckpoint = false`.


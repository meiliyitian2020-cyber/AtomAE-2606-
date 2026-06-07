# TaoAtom Agent Rebuild Development Guide

> Based on competitor teardown in `docs/competitor`.
> Current progress is intentionally ignored in the roadmap section; this is the target rebuild guide.

## 1. Final Product Definition

TaoAtom is an ordinary-user AE Agent:

```text
User natural language
  -> TaoAtom Chat
  -> Codex / Claude / OpenCode runtime
  -> TaoAtom prompt wrapper
  -> local MCP server
  -> AE JSX tools
  -> checkpoint / preview evidence
  -> Agent response and next-step adjustment
```

It is not a permanent wall of tool buttons. Tool buttons are DevTools, diagnostics, and acceptance scaffolding.

## 2. Non-Negotiable Exclusion

Do not implement:

- authorization gate
- login/account
- OTP
- trial
- purchase/unlock
- license key
- entitlement
- seat/machine access enforcement
- paid route state

Runtime health is allowed. User-provided API keys for optional image/audio features are allowed if they are not used as TaoAtom licensing.

## 3. Target Architecture

### 3.1 CEP Shell

Files:

- `CSXS/manifest.xml`
- `index.html`
- `settings.html`
- `dashboard.html`
- `custom-panel-host.html`
- `CSInterface.js`
- `polyfills.js`

Required behavior:

- Main panel opens to Chat.
- Settings opens as modeless runtime/settings window.
- Custom panel host supports slot query/id.
- Every HTML entry has visible fallback content before JS enhancement.
- DevTools is reachable but not the ordinary-user default.

### 3.2 Frontend Chat

Required behavior:

- Minimal top-level controls: model/provider selector, chat input, run/stop, new session, history/checkpoints access.
- Agent log/activity is visible.
- Tool calls are rendered as activity cards.
- Image previews appear inline.
- Natural-language Chat does not hardcode results.
- Natural-language Chat does not route common AE requests directly to local button handlers.

Allowed local commands:

- Explicit developer commands such as `/route history`.
- Explicit one-click verification button or exact verification command.
- Quick actions may call tools directly, but must be visually separate from normal Chat.

### 3.3 Prompt Layer

Files:

- `prompts/codex-system.md`
- `prompts/claude-system.md`
- `prompts/opencode-system.md`

Required prompt rules:

- You are TaoAtom, an AE Agent.
- Call `initialize_session` first for AE work.
- Inspect active comp first.
- Use targeted tools before broad scans.
- Use `run_extendscript` for AE changes.
- Create/use checkpoint before risky changes.
- Use `preview_frames` before claiming visual work is complete.
- Explain what changed in user language.
- Do not mention internal tool names unless the user asks.
- For destructive operations, confirm scope or use explicit ids.
- Do not use commercial/authorization logic.

### 3.4 Runtime Adapters

Adapters:

- Codex
- Claude Code
- OpenCode

Required shared interface:

```text
runAgent({
  agentId,
  modelId,
  cwd,
  prompt,
  systemPrompt,
  mcpConfig,
  resumeSessionId,
  attachments
}) -> {
  rawText,
  threadId,
  usage,
  toolEvents,
  exitCode
}
```

Provider requirements:

- Codex: use a real Codex command/server path, pass MCP config, pass developer/model instructions, parse JSON/tool events.
- Claude: stream JSON, pass MCP config, pass system prompt, parse assistant/tool/result events.
- OpenCode: inject MCP config, parse session/event output, capture tool usage.

Acceptance:

- A Chat request that needs AE must show MCP server start, model start, `initialize_session`, at least one AE tool call, and final response.

### 3.5 MCP Server

Required methods:

- `initialize`
- `ping`
- `tools/list`
- `tools/call`

Required tool groups:

- session/context
- project/layer inspection
- property/expression/keyframe inspection
- mutation through ExtendScript
- preview frames
- checkpoint list/create/revert/prune with explicit guards
- skills
- optional image/audio tools
- custom panel tools later

Required logs:

- tool call name
- input arguments
- start/end time
- result summary
- errors

### 3.6 AE JSX Layer

Load order:

1. `Polyfills.jsx`
2. `ModalBridge.jsx`
3. `JSON.jsx`
4. `Logger.jsx`
5. `AEKnowledgeExtractorV2.jsx`
6. `Checkpoints.jsx`
7. `Fonts.jsx`
8. TaoAtom enhancements: `ImageImport.jsx`, `ProjectTools.jsx`, `RunTelemetry.jsx`, `PreviewFrames.jsx`

Required contracts:

- Functions receive JSON strings or simple args.
- Functions return compact text or JSON.
- No native modal blocks during Agent runs.
- Errors include enough details for Agent repair.

## 4. Development Phases

### Phase A: Product Surface Reset

Goal:

- Chat-first, DevTools-second product.

Steps:

1. Main panel default view is Chat.
2. Reduce ordinary-user controls to primary Agent flow.
3. Move large button matrices under DevTools/Diagnostics.
4. Keep Run All Diagnostics as one-click fixture validation.
5. Remove Chat preflight routes that fake Agent execution for common AE tasks.

Validation:

- Typing “帮我看一下当前工程里有哪些图层” starts real runtime instead of instant local route output.
- Quick action buttons can still run direct diagnostic tools.

### Phase B: Real Agent Runtime Chain

Goal:

- A user request reaches Codex/Claude/OpenCode with MCP tools.

Steps:

1. Start MCP server before runtime for AE-specific tasks.
2. Build provider-specific prompt.
3. Inject MCP config into runtime.
4. Parse runtime event stream.
5. Render tool calls and results in Chat.
6. Persist runtime session id for resume.

Validation:

- Logs show spawned runtime command.
- Logs show MCP `tools/list` and `tools/call`.
- Chat final response comes from runtime output, not local formatter.

### Phase C: `initialize_session`

Goal:

- First tool gives useful, compact AE context.

Steps:

1. `initialize_session` calls active comp/layer summary.
2. Include custom instructions.
3. Include available skills.
4. Include checkpoint state.
5. Include project state only when requested.
6. Return warnings rather than failing hard when partial context fails.

Validation:

- Agent first tool call is `initialize_session`.
- Output includes active comp state.

### Phase D: Inspection Tools

Goal:

- Agent can understand AE project before editing.

Steps:

1. Implement/verify `project_overview`.
2. Implement/verify `list_layers`.
3. Implement/verify `search_project`.
4. Implement/verify `scan_property_tree`.
5. Implement/verify `get_properties`.
6. Implement/verify `inspect_property_capabilities`.
7. Implement/verify `get_expressions`.
8. Implement/verify `get_keyframes`.

Validation:

- Fixture project with text/masks/audio/parents/effects/keyframes returns correct facts.

### Phase E: Mutation Tool

Goal:

- Agent can safely change AE.

Steps:

1. `run_extendscript` creates checkpoint before mutation.
2. Wrap script in undo group.
3. Execute via AE bridge.
4. Return checkpoint id and diff.
5. Return expression errors.
6. Log exact code.

Validation:

- Prompt: “给当前合成加一个红色圆形放在中心，做一点缩放动画。”
- Expected: Agent inspects, runs ExtendScript, creates checkpoint, previews frames, responds with result.

### Phase F: Preview Evidence

Goal:

- Visual changes are proven.

Steps:

1. `preview_frames` renders active comp by default.
2. Support count/range/times.
3. Return files and image blocks.
4. Add grid/contact sheet for multiple frames.
5. Restore AE state.

Validation:

- After visual edit, Chat shows preview evidence.

### Phase G: Checkpoint UX

Goal:

- User can safely go back.

Steps:

1. Show latest checkpoint timeline in Chat/footer.
2. Let Agent create checkpoints before risky edits.
3. Let user list checkpoints.
4. Revert requires explicit id.
5. Prune requires explicit ids.

Validation:

- Create/list/revert/prune work on fixture project.
- Empty prune/revert is blocked.

### Phase H: Skills

Goal:

- Reusable AE workflows.

Steps:

1. Create local skill storage.
2. Expose available skills in `initialize_session`.
3. Add `create_skill`, `edit_skill`, `use_skill`.
4. Ensure skills are instructions, not canned outputs.

Validation:

- User can create a “brand lower-third style” skill and reuse it later.

### Phase I: Optional Generation Tools

Goal:

- Image/audio assist features.

Steps:

1. Add user-configured API key settings.
2. `generate_image` saves/imports images.
3. `transcribe_audio` writes transcript artifacts.
4. No payment/trial/entitlement gates.

Validation:

- Tool reports missing API key as setup error, not product authorization error.

### Phase J: Custom Panel Generation

Goal:

- Agent can create specialized persistent panels.

Steps:

1. Keep 10 pre-registered slots.
2. Implement registry and assignments.
3. Generate panel scaffold.
4. Generate `host/actions.jsx`.
5. Run panel actions.
6. Finalize panel.

Validation:

- User asks for a small color-control panel; Agent creates panel, tests action, and slot opens.

## 5. Current Implementation Gap Checklist

Observed current gap:

- Chat has local intent preflight that can bypass real runtime for common AE tasks.
- Guarded local preflight can block requests before Agent sees them.
- Large Tools surface is over-developed relative to final user shape.
- Some acceptance tooling validates button coverage more than Agent behavior.

Required refactor:

- Chat natural language must default to runtime.
- Local route shortcuts are only explicit developer/system commands.
- Agent logs must prove runtime/tool calls.
- Tools remain available under DevTools.

## 6. Manual Validation Prompts

Use these after rebuild:

1. “帮我看一下当前 AE 工程，告诉我当前合成里有哪些主要图层，以及你准备怎么改。”
2. “在当前合成中心加一个红色圆形，让它从 80% 缩放到 120%，持续 1 秒，然后给我预览看看。”
3. “这个效果太大了，缩小一点，保留刚才的动画节奏。”
4. “列出刚才创建的检查点，我想知道能回到哪几个版本。”
5. “回到刚才加圆形之前的那个版本。”

Expected:

- Agent uses MCP tools.
- Tool logs show real calls.
- Mutation creates checkpoint.
- Visual edits return preview.
- Revert uses explicit checkpoint id.


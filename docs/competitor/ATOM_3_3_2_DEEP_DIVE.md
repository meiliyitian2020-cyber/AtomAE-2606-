# Atom v3.3.2 Competitor Deep Dive

> Source package: `C:\Users\theo.liu\Documents\TaoAtom\Atom-v3.3.2-windows-x64`
> Analysis date: 2026-06-05
> Purpose: understand the competitor's AE Agent architecture deeply enough to guide TaoAtom development.

## 0. Boundary

This document describes the full competitor package, including commercial gates, because the user explicitly asked for a complete teardown.

Implementation boundary for TaoAtom:

- Allowed to study and recreate: CEP structure, panel/window topology, Agent workflow, MCP tool contract, AE JSX inspection/mutation/preview/checkpoint patterns, non-commercial settings, runtime detection, custom panel host architecture, UI interaction principles.
- Forbidden to reference, reuse, rewrite, port, or imitate: authorization, encryption, trial, paid plan, purchase, login, license key, entitlement, seat, subscription, account-gating, unlock-routing, and any commercial state logic.
- Commercial findings are documented only so TaoAtom can remove or avoid them cleanly.

## 1. Package Map

Root inventory:

| Area | Path | Role |
| --- | --- | --- |
| CEP manifest | `CSXS\manifest.xml` | Registers main panel, settings modeless window, and 10 custom panel slots. |
| Entrypoints | `index.html`, `settings.html`, `dashboard.html`, `custom-panel-host.html` | Four browser surfaces loaded by CEP. |
| Main bundles | `assets\main-6rclyLoP.js`, `assets\settings-Dt7oK2Ep.js`, `assets\dashboard-BMBovqzR.js`, `assets\custom-panel-host-COi4fN0M.js` | Minified Svelte/Vite panel apps and runtime logic. |
| JSX core | `jsx\*.jsx` | ExtendScript layer loaded into AE by the CEP panel. |
| Runtime deps | `node_modules\@openai\codex`, `node_modules\@anthropic-ai\claude-code`, `node_modules\opencode-ai` | Bundled Agent runtimes. |
| Assets | `fonts\*`, `assets\*.mp3` | Font and sound resources for UI feedback. |

Runtime versions found:

| Runtime | Package | Version | Binary |
| --- | --- | --- | --- |
| Codex | `@openai/codex` | `0.135.0` | `bin/codex.js` plus win32 vendor binary |
| Claude Code | `@anthropic-ai/claude-code` | `2.1.156` | `bin/claude.exe` |
| OpenCode | `opencode-ai` | `1.15.12` | `bin/opencode.exe` |

## 2. CEP Registration

Manifest facts:

- Bundle id: `com.atom-ae.extension`
- Bundle name: `Atom`
- Bundle version: `3.3.2`
- AE host: `AEFT [22.0,99.0]`
- Required CSXS runtime: `11.0`
- CEF flags for every surface:
  - `--enable-nodejs`
  - `--mixed-context`
  - `--allow-file-access-from-files`
  - `--disable-web-security`

Registered surfaces:

| Extension id | Entrypoint | CEP type | AutoVisible | Intended use |
| --- | --- | --- | --- | --- |
| `com.atom-ae.extension` | `./index.html` | `Panel` | true | Main chat/agent panel. |
| `com.atom-ae.extension.settings` | `./settings.html` | `Modeless` | true | Settings, runtime health, account/commercial UI, MCP mode. |
| `com.atom-ae.extension.custompanel1..10` | `./custom-panel-host.html?slot=N` | `Panel` | false | Reserved generated custom panel slots. |

Why this shape works:

- The main panel is always a dockable AE panel.
- Settings is modeless, so it can float without consuming a dock slot.
- Custom panels are registered up front because CEP cannot dynamically register new extension ids at runtime.
- Slot query parameters let one host bundle serve 10 panel instances.

TaoAtom implication:

- Keep main/settings/custom slots.
- Do not create extra top-level DevTools extensions unless required; extra IDs made earlier TaoAtom builds collide with AE/CEP cache.
- DevTools can remain a resource/page opened from settings or main panel.

## 3. HTML Bootstrap

`index.html` and `settings.html` preload `SUSE-Variable.ttf`, define the SUSE font, load their Vite bundle, then load `polyfills.js` and `CSInterface.js`.

`dashboard.html` and `custom-panel-host.html` are leaner resource shells that load their specific bundles plus CEP bridge files.

Why this shape:

- The Vite bundle owns most DOM creation.
- `CSInterface.js` is loaded globally to support CEP host calls.
- `polyfills.js` reduces old CEF breakage.

TaoAtom implication:

- Keep static fallback DOM in every entrypoint. The competitor can rely on its stable bundle; our earlier AE blank-screen failures showed TaoAtom needs visible HTML fallback before JS enhancement.

## 4. JSX Core Layer

`jsx\Main.jsx` is the loader. It establishes config fallback:

- `productName: Atom`
- `userDataFolder: atom`
- `eventPrefix: com.atom-ae.jsx`
- `bundleId: com.atom-ae.extension`

Load order:

1. `Polyfills.jsx`
2. `ModalBridge.jsx`
3. `JSON.jsx`
4. `Logger.jsx`
5. `AEKnowledgeExtractorV2.jsx`
6. `Checkpoints.jsx`
7. `Fonts.jsx`

Core behavior:

- Checks AE version >= 15.
- Stores current composition.
- Provides logging, error push, and modal bridge support.
- Exposes checkpoint and font functions to CEP.

Why this shape:

- AE ExtendScript is old and inconsistent, so polyfills and JSON are loaded before feature modules.
- Modal replacement prevents native AE alerts from blocking Agent automation.
- Logger uses CEP events so script-side errors appear in the panel.

TaoAtom implication:

- Preserve the loader order and function contracts.
- Keep TaoAtom-specific enhanced modules after the core modules.

## 5. Agent-First Product Chain

Competitor's normal path is not a Tools-button product. It is:

```text
User natural language
  -> main panel chat manager
  -> provider/model/session selection
  -> prepare AE bridge + local MCP server
  -> inject Atom system prompt + active comp context + custom instructions + skills
  -> launch Codex / Claude Code / OpenCode runtime
  -> runtime calls atom-ae MCP tools
  -> MCP tool executes CEP/Node/JSX/AE action
  -> results, images, diffs, checkpoints stream back to chat
```

Important functions found in the main bundle:

| Minified symbol | Role |
| --- | --- |
| `UL()` | Ensures AE bridge and local MCP server are ready, returns MCP server URL. |
| `LL(skillIds)` | Builds user-message context prefix from active comp, custom instructions, and skills. |
| `FL()` | Chooses working directory, preferring the saved AE project folder. |
| `RL(provider)` | Chooses runtime implementation: Codex, OpenCode, or Claude. |
| `w5()` | Handles `initialize_session`, returning instructions and live project state. |
| `$E()` | Handles JSON-RPC MCP requests. |
| `G5(name)` | Maps MCP tool name to its handler. |

Why this shape:

- The model does not guess AE state; `initialize_session` gives live project state.
- The model does not directly manipulate UI; it calls a constrained MCP tool surface.
- The user sees an Agent conversation, but the implementation is tool-driven.

TaoAtom implication:

- Our current local intent routing is useful as a fast preflight, but it must not become fake Agent behavior.
- Real completion requires model runtime -> tool call -> AE mutation/preview/checkpoint loop.

## 6. Prompt Wrapping

The competitor wraps every new session with provider-specific instructions.

Common prompt rules:

- Use Atom AE tools for AE work.
- Call `initialize_session` before other AE work.
- Use `run_extendscript` for AE modifications.
- Use `preview_frames` for visual proof after visual changes.
- Use checkpoint/revert when rollback is more efficient than incremental repair.
- Do not mention internal tool names to the user unless asked.
- Do not spawn subagents.
- Do task planning for complex requests.
- Custom panel work is only done when explicitly requested.

Provider variants:

| Runtime | Injection style |
| --- | --- |
| Codex | Starts `codex app-server`; passes prompt as `developerInstructions`. |
| Claude Code | Starts `claude` stream-json; passes prompt as `--system-prompt` when not resuming. |
| OpenCode | Starts OpenCode server; injects MCP config and system instructions into session flow. |

Why this shape:

- Different CLIs expose different system/developer instruction APIs.
- The product keeps one user experience while adapting to provider-specific session mechanics.

TaoAtom implication:

- Build explicit prompt files under TaoAtom, not hidden hardcoded results.
- Prompt must teach the model the AE workflow: inspect, plan, mutate, preview, checkpoint, explain.

## 7. Runtime Chains

### Codex

Observed flow:

1. Find bundled `codex`.
2. Build MCP server config with `atom-ae`.
3. Spawn `codex app-server`.
4. JSON-RPC initialize.
5. Check Codex account auth via runtime's own account/read path.
6. Start/resume/fork thread.
7. Send `turn/start`.
8. Parse streaming events into UI text, tool use, tool result, plan, usage.

Important runtime params:

- `approvalPolicy: "never"`
- `sandbox: "danger-full-access"`
- `cwd`: saved AE project folder or temp dir
- `developerInstructions`: Atom system prompt
- `config.mcp_servers`: local MCP server config
- `persistExtendedHistory: true`

### Claude Code

Observed flow:

1. Find bundled Claude Code executable.
2. Build MCP config file.
3. Spawn Claude with stream JSON input/output.
4. Pass model, effort, resume/fork args.
5. Pass `--dangerously-skip-permissions`.
6. Disallow plan-mode/ask-user tools.
7. Parse JSON stdout into messages/tool calls.

### OpenCode

Observed flow:

1. Find `opencode`.
2. Pick a free local port.
3. Start OpenCode server.
4. Inject MCP config through `OPENCODE_CONFIG_CONTENT`.
5. Wait for HTTP endpoints such as `/config` or `/session/status`.
6. Use HTTP/session endpoints and parse event lines.

TaoAtom implication:

- Runtime adapters should normalize events into one UI message model.
- Each provider still needs its own launch, resume, MCP injection, and event parser.

## 8. Local MCP Server

Protocol support:

- `initialize`
- `notifications/initialized`
- `notifications/cancelled`
- `ping`
- `tools/list`
- `tools/call`
- `prompts/list` empty
- `resources/list` empty
- `resources/templates/list` empty
- `resources/read` unsupported

Readiness behavior:

- Protected AE tools are blocked until Atom initialization is complete.
- Several project-affecting tools are serialized through a promise queue to avoid concurrent AE mutation.
- `initialize_session` is always available and is the intended first call.

Why this shape:

- AE is single-threaded and not safe for overlapping mutations.
- MCP gives Codex/Claude/OpenCode one shared tool protocol.
- The product can expose many tool capabilities without cluttering the user UI.

TaoAtom implication:

- Build the real Agent around an MCP server and tool registry.
- The main chat should call runtime tools, not return prewritten success text.

## 9. Preview Pipeline

`preview_frames` is a high-value competitor feature.

Observed behavior:

- Defaults to active comp if `compId` omitted.
- Samples motion automatically: 6/8/10 frames depending duration.
- Uses 600px default width with cap/fallback.
- Supports explicit times, range, count, diff mode, ROI crop.
- Captures PNG through AE `saveFrameToPng` style logic.
- Waits for PNG completion by checking PNG tail/IEND.
- Builds separate images for <=2 frames and grid/contact sheet for more.
- Restores active comp and project color depth where possible.

Why this shape:

- Agent work in AE needs visual evidence.
- Multiple sampled frames catch motion errors better than one still.
- PNG completion polling avoids reading half-written files.

TaoAtom implication:

- Treat preview as part of the Agent done-definition for visual tasks.
- Chat answer should include returned preview frames or paths.

## 10. Checkpoint Pipeline

Checkpoint functions:

- `atom_createCheckpoint(stepMetaJson)`
- `atom_revertToCheckpoint(optionsJson)`
- `atom_listCheckpoints()`
- `atom_pruneCheckpoints(optionsJson)`
- `atom_projectDirty()`
- `atom_saveProject()`

Storage:

- Checkpoint folder: `<projectDir>\_atom_checkpoints`
- Manifest: `<projectDir>\<projectBase>.atom-agent.json`
- Checkpoint file: `<projectBase>_atom_step-###_<timestamp>.aep`

Safety design:

- Requires a saved project; prompts save dialog if needed.
- Saves dirty project before copying.
- Writes manifest to `.tmp`, verifies nonzero, backs up `.bak`, then copies over target.
- Uses explicit checkpoint ids.
- Prune only deletes provided ids.
- Revert can optionally create a branch checkpoint before overwrite.

Why this shape:

- AE edits are high-risk and visual iteration is exploratory.
- Manifest corruption is likely if write is interrupted, so `.tmp` and `.bak` are defensive.
- Explicit ids prevent broad destructive cleanup.

TaoAtom implication:

- Keep explicit id guards.
- Agent may suggest revert/prune, but broad natural language should not silently delete/revert without explicit confirmation path.

## 11. Font Pipeline

`Fonts.jsx` uses a hybrid strategy:

- AE 24+: `app.fonts.allFonts`, with `pollForAndPushNonSystemFontFoldersChanges()` when available.
- Windows fallback: PowerShell + `.NET System.Drawing.Text.InstalledFontCollection`.
- macOS fallback: `/usr/bin/atsutil fonts -list`.
- macOS hybrid: merge OS fonts missed by AE API.

Why this shape:

- AE's font API can miss OS fonts or only exist on newer AE versions.
- OS fallback makes font selection usable in older or incomplete host states.

TaoAtom implication:

- Our PowerShell JSON registry fix is valid for Windows parity.
- Keep cross-checking font count against OS enumeration in validation.

## 12. Custom Panel Chain

Competitor uses one `custom-panel-host.html` for 10 reserved slots.

Storage under CEP userData:

- `Atom\custom-panels\registry.json`
- `Atom\custom-panels\assignments.json`
- `Atom\custom-panels\sessions.json`
- Panel folders with generated UI and `host/actions.jsx`

Slot resolution:

- First from `?slot=N`
- Fallback from extension id suffix `.custompanelN`

Host-message methods:

- `panel.ready`
- `panel.resize`
- `panel.runAction`
- `panel.storage.get`
- `panel.storage.set`
- `panel.notify`
- `panel.openExternalUrl`
- `ae.projectOverview`
- `ae.listLayers`
- `ae.getProperties`
- `ae.previewFrames`

Agent custom panel tools:

- `initialize_custom_panel`
- `run_panel_action`
- `finalize_custom_panel`

Why this shape:

- CEP panels must be declared ahead of time.
- Agent can generate panel files into userData, then bind them to reserved slots.
- `host/actions.jsx` separates AE host behavior from panel UI.

TaoAtom implication:

- Keep custom panels as an advanced Agent capability, not the core first-screen product.
- Reuse the reserved-slot architecture.

## 13. Skills

The competitor stores and injects local Atom skills:

- `create_skill`: writes durable reusable instructions after inspection.
- `edit_skill`: targeted edits.
- `use_skill`: loads a saved skill by id/query.
- `initialize_session` includes an `<available_skills>` block.

Why this shape:

- AE workflows repeat across projects.
- The Agent can reuse domain rules without the user restating them.

TaoAtom implication:

- Skills should be user/workflow memory for AE operations, not hidden canned verification responses.

## 14. Image And Audio Tools

Image tool:

- `generate_image`
- Uses OpenRouter image generation.
- Supports single prompt, multi prompt, aspect ratio, count.
- Auto-imports generated assets into AE and returns file paths/item ids.

Audio tool:

- `transcribe_audio`
- Uses ElevenLabs Scribe v2.
- Accepts one file or batch.
- Writes project-local transcript artifacts with word timings.
- Adds display timing by default for caption editing.

TaoAtom implication:

- These are Agent tools, not UI buttons first.
- API keys/settings can exist, but no paid-product gating should be added.

## 15. Settings And Dashboard

Non-commercial settings categories:

- runtime agent/provider/model selection
- custom instructions
- image model
- checkpoints enabled
- UI log filters and sounds
- MCP mode settings

Sensitive keys:

- OpenRouter/API key and ElevenLabs key are encrypted/redacted in settings logs.

Dashboard:

- A DevTools-style surface loaded by `dashboard.html`.
- Useful for iframe/debug and panel health, but not central to ordinary user flow.

TaoAtom implication:

- Settings should focus on runtime/model/tool configuration.
- Account/trial/plan pages must be removed.
- DevTools should stay as developer diagnostics.

## 16. Product Shape Conclusion

The competitor is best understood as:

```text
AE Agent platform
  + CEP shell
  + local model runtimes
  + MCP AE tool server
  + JSX AE execution layer
  + checkpoint/preview evidence loop
  + optional generated custom panels
  + commercial gate wrapped around the product
```

For TaoAtom, the target complete product is:

```text
Ordinary-user AE Agent
  -> small chat-first panel
  -> natural-language request
  -> real Codex/Claude/OpenCode runtime
  -> model decides tools
  -> tool calls inspect/mutate AE
  -> checkpoint before risky work
  -> preview returned after visual work
  -> user can ask for adjustments or revert
```

Tools buttons are not the product. They are diagnostics, acceptance scaffolding, and low-level tool evidence while building the Agent platform.

## 17. Feature Implementation Expansion

This section expands each observed product feature into the concrete implementation chain found in the competitor package.

### 17.1 Main Chat Panel

Implementation:

1. CEP loads `index.html`.
2. `index.html` loads `polyfills.js`, `CSInterface.js`, and `assets\main-6rclyLoP.js`.
3. The Svelte app initializes settings, theme, auth route state, AE bridge, log store, session store, and runtime detection.
4. Chat input creates or resumes a local session object.
5. The selected provider controls which runtime adapter is used.
6. Before sending an AE task, the app starts or verifies the AE bridge and local MCP server.
7. The user request is wrapped with system/developer instructions plus conversation replay.
8. The runtime process emits messages, tool calls, and tool results.
9. The panel renders assistant text, grouped tool activity, image previews, JSON/code blocks, and errors.

Key implementation idea:

- The chat panel is the orchestrator. It does not itself know how to edit AE; it delegates to the Agent runtime and MCP tools.

### 17.2 Session And History

Implementation:

1. Each chat session has ids, revision graph, active revision id, branch metadata, attachments, history sessions, checkpoint state, runtime state, and messages.
2. New messages append to the active revision.
3. Branch/fork/replace operations create alternate revision paths rather than overwriting all history.
4. Runtime ids from Codex/Claude/OpenCode are stored so the next turn can resume.
5. Conversation replay is trimmed by message count and character/token budget before being sent to the runtime.
6. Checkpoint footer state follows the latest assistant message unless the user anchors it.

Why:

- AE work is iterative. Users need to fork from a prior point, retry, or revert without losing the previous branch.

TaoAtom requirement:

- Preserve revision/session state, but do not fake model output with local route cards.

### 17.3 Runtime Health

Implementation:

1. Settings and main panel inspect bundled and external runtime paths.
2. Runtime detection checks executable existence and basic command readiness.
3. Provider status is normalized into installed/authenticated/ready/error-like states.
4. The UI exposes selected model and available model list.
5. OpenCode model discovery can inspect configured providers and credentials.

Why:

- Runtime failures must be diagnosed before the Agent starts. Otherwise the user sees a silent no-op or instant fake completion.

TaoAtom requirement:

- Runtime health is non-commercial. It should report local availability only.

### 17.4 Prompt Injection

Implementation:

1. Provider-specific prompt builder creates a long system/developer prompt.
2. The prompt includes AE operation rules, tool rules, preview rules, custom panel rules, and communication rules.
3. `initialize_session` returns active project state and available skills as runtime-visible context.
4. User custom instructions are appended in a delimited block.
5. Skills are appended either as a list or selected skill details.

Why:

- A generic coding Agent does not know AE host constraints. The prompt converts it into an AE Agent.

TaoAtom requirement:

- Prompt files must be treated as product-critical code.
- Prompt rules must require real MCP calls for AE work and visual preview after changes.

### 17.5 MCP Server

Implementation:

1. Main panel starts a local HTTP JSON-RPC server.
2. Runtime receives MCP config pointing at `http://127.0.0.1:<port>/mcp`.
3. `initialize` returns protocol version, capabilities, and server instructions.
4. `tools/list` returns schemas for AE tools.
5. `tools/call` maps tool name to a handler.
6. Tool calls are logged with call/result/error and duration.
7. Protected tools are blocked while the bridge is not ready.
8. Some tool handlers are serialized to avoid overlapping AE operations.

Why:

- MCP lets different runtimes use the same AE tool contract.
- AE is single-threaded enough that serialized mutation is safer.

TaoAtom requirement:

- MCP tool calls must be visible in logs so a user can verify whether the Agent actually worked.

### 17.6 AE Bridge

Implementation:

1. The browser side uses `CSInterface.evalScript`.
2. `Main.jsx` loads all ExtendScript modules into AE.
3. Browser handlers pass JSON strings to JSX functions.
4. JSX returns text or JSON, then the browser formats it into chat/tool blocks.
5. Errors are caught and logged through CEP events.

Why:

- CEP Node/browser cannot directly touch AE project internals. ExtendScript is the host operation layer.

TaoAtom requirement:

- The bridge should expose small, named functions and normalize errors.

### 17.7 Project Overview

Implementation:

1. JSX enumerates `app.project.items`.
2. Compositions are listed with id, name, size, duration, fps, layer count.
3. Active comp is reported first.
4. Footage is grouped separately from solids and folders.
5. Solids are deduplicated by size/color/name list.
6. Output is compact text for model readability.

Why:

- The Agent needs a map of the project, but full property trees would waste context.

TaoAtom requirement:

- Use overview only for project-wide discovery; use targeted layer/property tools for edits.

### 17.8 Layer Listing

Implementation:

1. Defaults to active comp when no `compId` is passed.
2. Supports offset/limit paging.
3. Lists layer id, name, type, enabled/disabled, lock/solo/3D/effect count/parent/timing.
4. Output is a table-like text block.

Why:

- Layer ids are needed for safe later tool calls.

TaoAtom requirement:

- Agent should normally call this before mutation if the target layer is ambiguous.

### 17.9 Property And Expression Inspection

Implementation:

1. `scan_property_tree` incrementally walks AE property groups.
2. `get_properties` fetches property values once a path/query is known.
3. `inspect_property_capabilities` checks whether a property can vary over time, accept expressions, and has value limits.
4. `get_expressions` scans expression-enabled properties and groups or caps output for large comps.
5. `get_keyframes` scans animated properties or a specified property.

Why:

- AE property trees are huge. The Agent must inspect only the relevant area.

TaoAtom requirement:

- Avoid broad full-comp scans unless needed.
- Use capabilities before writing values or expressions.

### 17.10 ExtendScript Mutation

Implementation:

1. Tool receives raw ExtendScript.
2. Before mutation, it creates a checkpoint when checkpointing is enabled.
3. Script is wrapped in an undo group.
4. Script executes in AE.
5. Result includes diff-like project summary, changed layers/properties, diagnostics, expression errors.
6. The Agent is expected to call preview after visual edits.

Why:

- ExtendScript is the only complete AE automation surface.
- Checkpoint and diff make unsafe host changes recoverable and auditable.

TaoAtom requirement:

- Do not auto-run hidden local scripts as a shortcut for Chat.
- Model-authored or user-supplied scripts must be logged with checkpoint id.

### 17.11 Preview Frames

Implementation:

1. Resolve comp.
2. Select times by explicit args or auto sample.
3. Render PNG files through AE.
4. Wait until each file is complete.
5. Optionally crop ROI or build diff/grid.
6. Return MCP content with image blocks and text metadata.
7. Restore AE state.

Why:

- Visual proof is the main acceptance artifact for motion work.

TaoAtom requirement:

- Final Agent response after a visual change should include preview evidence or explain why preview failed.

### 17.12 Checkpoints

Implementation:

1. Ensure project is saved.
2. Save dirty project if needed.
3. Copy `.aep` to `_atom_checkpoints`.
4. Append manifest entry.
5. Revert closes current project, copies checkpoint over canonical path, opens project.
6. Prune accepts explicit ids and removes only those.

Why:

- AE projects are binary and hard to diff; copying the `.aep` is reliable.

TaoAtom requirement:

- Keep explicit rollback ids.
- Let Agent create checkpoints before edits, but keep destructive prune/revert auditable.

### 17.13 Custom Panel Builder

Implementation:

1. Ten CEP panel slots are pre-registered.
2. Main Agent can call `initialize_custom_panel`.
3. Files are written under CEP userData custom panel folder.
4. `registry.json` tracks panel definitions.
5. `assignments.json` maps panel ids to slot ids.
6. Generated UI runs inside `custom-panel-host.html`.
7. Panel UI messages call host methods.
8. `host/actions.jsx` performs AE operations for that generated panel.
9. `run_panel_action` tests actions.
10. `finalize_custom_panel` validates and publishes.

Why:

- Users may ask for persistent specialized UI, but CEP requires predeclared slots.

TaoAtom requirement:

- Implement after core Agent stability.

### 17.14 Skills

Implementation:

1. Skills are persisted local instruction objects.
2. `initialize_session` exposes available skills.
3. Agent can create or edit skills after inspecting files/project.
4. Agent can use a skill by id/query in later requests.

Why:

- Repeated AE workflows should not require repeated prompt engineering.

TaoAtom requirement:

- Skills are durable AE workflow instructions, not a place for canned verification outputs.

### 17.15 Image Generation

Implementation:

1. User asks for image generation.
2. Agent calls `generate_image`.
3. Tool sends prompt(s) to OpenRouter image model.
4. Saves generated images to disk.
5. Imports them into AE project.
6. Returns file paths and AE item ids.

Why:

- Motion design often needs generated graphic assets.

TaoAtom requirement:

- Optional external API key feature; no paywall or entitlement gate.

### 17.16 Audio Transcription

Implementation:

1. Agent calls `transcribe_audio` with audio path(s).
2. Tool sends files to ElevenLabs Scribe v2.
3. Writes transcript artifacts with word timestamps.
4. Adds display hold timing for natural captions by default.
5. Agent can use transcript for captions or timing edits.

Why:

- Captions and transcript-driven animation need word-level timing.

TaoAtom requirement:

- Optional external API key feature; no commercial gate.

### 17.17 Dashboard / DevTools

Implementation:

1. `dashboard.html` loads a separate dashboard bundle.
2. It acts as a development/debugging surface.
3. It can show panel state, open targets, or inspect embedded surfaces.
4. It is not the ordinary-user product flow.

Why:

- Complex CEP/Agent integrations need diagnostics.

TaoAtom requirement:

- Keep DevTools hidden behind settings or developer controls.
- Do not let DevTools button sprawl define the final product.

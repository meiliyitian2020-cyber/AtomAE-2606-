# Atom v3.3.2 MCP And AE Tool Matrix

> Source: `assets\main-6rclyLoP.js`, `jsx\*.jsx`
> Purpose: define what the competitor gives its Agent, and what TaoAtom should recreate or exclude.

## 1. MCP Tool Registry

| Tool | Category | Required input | Side effect | Competitor intent | TaoAtom status |
| --- | --- | --- | --- | --- | --- |
| `initialize_session` | Session/context | none | Read-only | First call in every AE session; returns instructions, active comp state, custom instructions, skills. | Must implement as real runtime context, not canned text. |
| `run_extendscript` | AE mutation | `code` | Mutates AE | Executes ExtendScript with undo/checkpoint/diff/expression-error reporting. | Core Agent capability; requires explicit safety/checkpoint behavior. |
| `initialize_custom_panel` | Custom panel | `name` | Writes panel files | Creates generated panel scaffold with UI and `host/actions.jsx`. | Advanced capability; later phase. |
| `run_panel_action` | Custom panel | `panel_id`, `action` | Usually mutates AE | Runs generated host action inside AE. | Advanced capability; needs slot host first. |
| `finalize_custom_panel` | Custom panel | `panel_id` | Writes/validates panel | Builds, smoke-tests, registers finished custom panel. | Advanced capability. |
| `revert_checkpoint` | Checkpoint | `checkpointId` | Replaces current `.aep` | Reverts to explicit checkpoint. | Keep explicit-id guard; no broad NL auto-revert. |
| `list_checkpoints` | Checkpoint | none | Read-only | Lists recent checkpoint manifest entries. | Must implement. |
| `project_overview` | Project inspection | none | Read-only | Active comp, comps, footage, solids, folders. | Must implement. |
| `list_layers` | Comp inspection | optional `compId` | Read-only | Layer list with flags, parent, timing, effects. | Must implement. |
| `get_expressions` | Comp inspection | `compId` | Read-only | Reads expressions, groups duplicates, caps large output. | Must implement. |
| `get_properties` | Property inspection | `compId`, `layerIds`, `query` | Read-only | Searches properties by path/name with relevance ranking. | Must implement. |
| `inspect_property_capabilities` | Property inspection | `compId`, `layerId`, `prop` | Read-only | Checks mutability, value constraints before edit. | Must implement before robust property edits. |
| `scan_property_tree` | Property inspection | `compId`, `layerIds` | Read-only | Incremental property tree scan with path/depth/query/paging. | Must implement. |
| `get_keyframes` | Animation inspection | `compId`, `layerIds` | Read-only | Gets animated properties or specific property keys. | Must implement. |
| `search_project` | Project search | `query` | Read-only | Finds matching layers across comps. | Must implement. |
| `preview_frames` | Visual evidence | optional comp/time args | Renders preview files | Captures frames/grid/diff/ROI and returns images. | Core Agent capability. |
| `create_skill` | Skills | `name`, `description`, `instructions` | Writes local skill | Creates durable local skill. | Later phase; useful for workflows. |
| `edit_skill` | Skills | `id` | Writes local skill | Updates skill fields. | Later phase. |
| `use_skill` | Skills | `id` or `query` | Read-only | Loads saved skill into session. | Later phase. |
| `generate_image` | External generation | `prompt` or `prompts` | Writes/imports image | Generates via OpenRouter and imports into AE. | Optional; no commercial gate. |
| `transcribe_audio` | External transcription | `audioPath` or `audioPaths` | Writes transcripts | Uses ElevenLabs Scribe v2 with word timings. | Optional; no commercial gate. |
| `create_rig` | AE rigging | `name`, `controls` | Writes FFX/applies layer | Creates pseudo-effect control rig. | Useful advanced Agent tool. |
| `dev_refresh` | Dev only | none | Reloads panel | Development refresh, only when user explicitly asks. | DevTools only. |

## 2. Protected Tool Set

The competitor treats these as MCP-readiness protected:

- `initialize_session`
- `run_panel_action`
- `project_overview`
- `list_layers`
- `get_expressions`
- `get_properties`
- `inspect_property_capabilities`
- `scan_property_tree`
- `get_keyframes`
- `search_project`
- `preview_frames`
- `run_extendscript`
- `revert_checkpoint`
- `generate_image`
- `create_rig`

Why:

- Most require AE bridge, project state, external runtime, or serialized host access.
- Returning a clear "still initializing" error is better than silent failure.

TaoAtom requirement:

- Add a centralized ready gate around real Agent tool calls.
- Do not let Chat report completion if tools were not actually called.

## 3. AE JSX Module Matrix

| Module | Export / role | What it does | TaoAtom implication |
| --- | --- | --- | --- |
| `Main.jsx` | loader and helpers | Loads core JSX, checks AE version, stores comp, logs. | Keep load order and config. |
| `Polyfills.jsx` | compatibility | Fills old ExtendScript gaps. | Required. |
| `JSON.jsx` | JSON parsing/stringifying | Ensures JSON support in ExtendScript. | Required. |
| `Logger.jsx` | log/event bridge | Uses `PlugPlugExternalObject` and CSXSEvent to push logs/errors. | Required for visible Agent tool evidence. |
| `ModalBridge.jsx` | modal replacement | Replaces `alert` and `confirm`; alerts become CEP toasts; confirm uses async response and safe default. | Required so Agent scripts don't block AE. |
| `AEKnowledgeExtractorV2.jsx` | host capability extraction | Creates temp comp/layers/effects to discover layer/effect/property metadata. | Useful for property capability database and rigging. |
| `Checkpoints.jsx` | checkpoint manifest/copy/revert/prune | Saves `.aep` snapshots and manifest with tmp/bak safety. | Core rollback layer. |
| `Fonts.jsx` | font enumeration | AE API plus OS fallback. | Already matched with Windows parity strategy. |

## 4. Preview Implementation Details

| Step | Competitor behavior | Why it matters |
| --- | --- | --- |
| Resolve comp | Uses explicit comp id or active comp. | Natural language can omit ids. |
| Choose times | Explicit times, range/count, or auto-sampling. | Motion needs multiple frames. |
| Clamp times | Keeps captures inside comp duration. | Avoids AE render errors. |
| Lower bpc temporarily | Converts high-bpc project to 8 bpc for capture when needed. | Avoids color/render edge failures. |
| Render PNG | Uses AE frame capture into temp path. | Model can see visual state. |
| Poll file complete | Checks PNG tail/IEND. | Avoids half-written images. |
| Build output | Separate images or grid/contact sheet, optional diff/ROI. | Better chat evidence. |
| Restore state | Attempts to restore active comp and project settings. | Prevents tool side effects. |

## 5. Checkpoint Implementation Details

| Step | Competitor behavior | Why it matters |
| --- | --- | --- |
| Project saved check | Calls save dialog when needed. | Checkpoints need canonical project file. |
| Dirty project save | Saves before snapshot. | Snapshot reflects current state. |
| Snapshot copy | Copies `.aep` to `_atom_checkpoints`. | Fast, host-native rollback. |
| Manifest append | Adds id, label, stepIndex, timestamp, paths, notes. | Human and Agent can choose rollback point. |
| Tmp write | Writes JSON to `.tmp`, verifies nonzero. | Prevents corrupted 0-byte manifest. |
| Backup | Copies old manifest to `.bak`. | Recover from interrupted write. |
| Explicit revert | Requires checkpoint id. | Prevents broad accidental rollback. |
| Explicit prune | Requires id list. | Prevents destructive cleanup. |

## 6. Agent Runtime Adapter Matrix

| Concern | Codex | Claude Code | OpenCode | TaoAtom requirement |
| --- | --- | --- | --- | --- |
| Launch mode | `codex app-server` | `claude` stream-json | local HTTP server | Separate adapters. |
| Prompt injection | `developerInstructions` | `--system-prompt` | session/config content | Provider-specific prompt adapter. |
| MCP injection | app-server config | MCP config file | `OPENCODE_CONFIG_CONTENT` | One internal MCP config shape. |
| Resume | thread resume/fork | `--resume` / fork args | session APIs | Unified session state. |
| Events | JSON-RPC/event stream | stream JSON lines | HTTP/event lines | Normalize to common UI events. |
| Permissions | approval never, full sandbox | skip permissions | server mode | Explicit user-facing safety at tool layer. |

## 7. Recommended TaoAtom Build Order

1. Real MCP server and `tools/list`/`tools/call` contract.
2. `initialize_session`, `project_overview`, `list_layers`, `preview_frames`, checkpoint list/create/revert guard.
3. Codex adapter end-to-end with real tool call logs.
4. Claude/OpenCode adapters.
5. Prompt wrapper files and active comp/skill injection.
6. ExtendScript mutation with checkpoint before edit and preview after edit.
7. Custom panel generation.
8. Skills.
9. Image/audio tools.

## 8. Detailed Tool Behavior Contracts

### `initialize_session`

Implementation contract:

- Must be safe to call repeatedly.
- First call returns full instructions plus current active comp state.
- Later call with `include:["project_state"]` can refresh live project state.
- Should include custom instructions and available skills.
- Should not mutate AE.
- Should return a clear diagnostic if the AE bridge is unavailable.

Expected Agent use:

- Always first tool in a new AE work session.
- Re-run after project changes, AE reconnect, or ambiguous state.

### `run_extendscript`

Implementation contract:

- Input is exact ExtendScript source.
- Create checkpoint before mutation when checkpoints are enabled.
- Wrap with undo group.
- Execute through `evalScript`.
- Return script result, checkpoint id, compact diff, touched layers/properties, failed mutation diagnostics, expression errors.
- Never hide the actual code that ran from logs.

Expected Agent use:

- Use for AE changes after inspection.
- After visual changes, call `preview_frames`.
- If result is bad, call `revert_checkpoint` or do targeted repair.

### `preview_frames`

Implementation contract:

- Default active comp.
- Accept explicit `times`, `range`, `count`, `diff`, `roi`, `maxWidth`.
- Auto-sample when no times are provided.
- Render PNG files and verify file completion.
- Return text metadata plus image content.
- Restore AE state.

Expected Agent use:

- Use before claiming a visual edit is done.
- Use multiple frames for motion.

### `project_overview`

Implementation contract:

- Return active comp, all comps, solids, footage, folders.
- Include item ids.
- Keep output concise enough for model context.
- Do not scan deep property trees.

Expected Agent use:

- Use for cross-comp discovery or asset search.
- Avoid for simple active-comp edits when active state is enough.

### `list_layers`

Implementation contract:

- Default active comp.
- Support `offset` and `limit`.
- Include layer id/index/name/type/state/effects/parent/timing.

Expected Agent use:

- Use to identify layer ids before editing.

### `scan_property_tree`

Implementation contract:

- Require comp/layer scope where possible.
- Support `path`, `depth`, `query`, `offset`, `limit`.
- Return matchName paths and display names.

Expected Agent use:

- Use incrementally.
- Do not dump entire tree unless user asks for analysis.

### `get_properties`

Implementation contract:

- Return current values for targeted paths/query results.
- Preserve enough path/id metadata for a later mutation.

Expected Agent use:

- Use after `scan_property_tree` identifies likely property paths.

### `inspect_property_capabilities`

Implementation contract:

- Report can-set-value, can-vary-over-time, can-set-expression, dimension, min/max/default when available.
- Return failure reason if path does not resolve.

Expected Agent use:

- Use before setting values, expressions, or keyframes on unfamiliar properties.

### `get_keyframes`

Implementation contract:

- Scan all animated properties when no prop/path provided.
- Return times, values, interpolation/easing where available.
- Accept `layerIds` for selected-scope operations.

Expected Agent use:

- Use when user asks to change timing or animation.

### `get_expressions`

Implementation contract:

- Return expression source and property paths.
- Group repeated expressions when output is large.
- Include expression error status when available.

Expected Agent use:

- Use before editing expression-heavy comps.

### `search_project`

Implementation contract:

- Search layers across comps by name.
- Return comp id/name and layer id/name.

Expected Agent use:

- Use when user names a layer/object without a comp id.

### Checkpoint tools

Implementation contract:

- `list_checkpoints` is read-only.
- `revert_checkpoint` requires explicit id.
- `prune_checkpoints` requires explicit id list.
- `create_checkpoint` may be available internally before mutation.

Expected Agent use:

- Create before risky edit.
- List before asking user which version to restore.
- Revert only when id is known and user intent is clear.

### Skill tools

Implementation contract:

- Persist plain local instruction files/records.
- Include name, description, instructions, optional attachments.
- Expose available skill summaries in `initialize_session`.

Expected Agent use:

- Create only after enough inspection to make a durable workflow.

### Image/audio tools

Implementation contract:

- External API keys are user-configured settings.
- Save generated/transcribed artifacts locally.
- Return file paths and AE item/transcript metadata.
- No authorization/pay/trial/seat gate.

Expected Agent use:

- Use only when user explicitly needs image generation or audio transcription.

## 9. Tool Surface vs User Surface

Competitor distinction:

| Surface | Audience | Behavior |
| --- | --- | --- |
| Chat | Ordinary user | Natural language. Runtime chooses tools. |
| MCP tools | Agent/runtime | Machine-readable AE capabilities. |
| DevTools/dashboard | Developer | Inspect state, debug, diagnose. |
| Custom panel | User after generation | Specialized persistent workflow UI. |

TaoAtom rule:

- Do not turn every MCP tool into a permanent ordinary-user button.
- Buttons may exist for diagnostics and acceptance, but the final product path is Chat-first.

# V6.8.1 to V6.9.0 Rollout Plan

## Rule

Each small version must contain 10 manual verification items, a local restore commit/tag, and a pushed remote branch/tag. The fixture AE project is not committed.

## Planned Versions

### V6.8.1 - Audit Review Tools

Goal: read the latest `*_project_audit.json` from `.tool-exports` and validate it inside TaoAtom.

Verification items:

- [ ] Latest Audit
- [ ] Audit Summary
- [ ] Audit Failures
- [ ] Audit Coverage
- [ ] Audit Selected
- [ ] Audit Side Effects
- [ ] Audit Text
- [ ] Audit Timeline
- [ ] Audit Media
- [ ] Audit Evidence

### V6.8.2 - Audit Baseline Compare

Goal: save a verified audit as a baseline and compare later runs against it.

Verification items:

- [ ] Save Baseline
- [ ] Baseline Summary
- [ ] Compare Baseline
- [ ] Count Drift
- [ ] Coverage Drift
- [ ] Selected Drift
- [ ] Error Drift
- [ ] Export Diff
- [ ] Baseline Path
- [ ] Baseline Reset Guard

### V6.8.3 - Fixture Builder Helpers

Goal: guide creation of a complete AE fixture from inside the panel.

Verification items:

- [ ] Fixture Checklist
- [ ] Fixture Missing
- [ ] Fixture Text
- [ ] Fixture Media
- [ ] Fixture Timeline
- [ ] Fixture 3D
- [ ] Fixture Selected
- [ ] Fixture Naming
- [ ] Fixture Risk
- [ ] Fixture Export

### V6.8.4 - Tool Registry Hardening

Goal: make tool definitions queryable, grouped, and easier for Agent dispatch.

Verification items:

- [ ] Registry JSON
- [ ] Registry Groups
- [ ] Registry Readonly
- [ ] Registry Side Effects
- [ ] Registry Agent Names
- [ ] Registry Missing Bridge
- [ ] Registry Missing Button
- [ ] Registry Duplicate Label
- [ ] Registry Export
- [ ] Registry Search

### V6.8.5 - Agent Tool Routing Prep

Goal: prepare a cleaner layer between Chat intent and AE tools.

Verification items:

- [ ] Intent Overview
- [ ] Intent Layers
- [ ] Intent Expressions
- [ ] Intent Keyframes
- [ ] Intent Audit
- [ ] Intent Checkpoints
- [ ] Intent Preview
- [ ] Intent Readonly Guard
- [ ] Intent Unknown
- [ ] Intent Export

### V6.8.6 - Checkpoint UX Hardening

Goal: make checkpoint state safer and clearer without changing destructive guardrails.

Verification items:

- [ ] Checkpoint State
- [ ] Checkpoint Manifest
- [ ] Checkpoint Explicit ID
- [ ] Checkpoint Empty Guard
- [ ] Checkpoint Revert Preview
- [ ] Checkpoint Prune Preview
- [ ] Checkpoint Path
- [ ] Checkpoint Export
- [ ] Checkpoint Timeline
- [ ] Checkpoint Error

### V6.8.7 - Preview Evidence Handoff

Goal: standardize preview-frame evidence with audit/export records.

Verification items:

- [ ] Preview Current Evidence
- [ ] Preview Range Evidence
- [ ] Preview Times Evidence
- [ ] Preview Paths
- [ ] Preview Gallery
- [ ] Preview Missing Active Comp
- [ ] Preview Export JSON
- [ ] Preview Export Markdown
- [ ] Preview Size Guard
- [ ] Preview Error

### V6.8.8 - Runtime Diagnostics Handoff

Goal: make runtime health evidence exportable and comparable.

Verification items:

- [ ] Runtime Summary
- [ ] Codex Runtime
- [ ] Claude Runtime
- [ ] OpenCode Runtime
- [ ] Local Command
- [ ] CEP Bridge
- [ ] MCP State
- [ ] Runtime Export JSON
- [ ] Runtime Export Markdown
- [ ] Runtime No License Logic

### V6.8.9 - Product Surface Cleanup

Goal: separate user-facing core tools from advanced diagnostic tools.

Verification items:

- [ ] Core Mode
- [ ] Advanced Mode
- [ ] Audit Mode
- [ ] Export Mode
- [ ] Selected Mode
- [ ] Naming Mode
- [ ] Empty Mode
- [ ] Mode Persistence
- [ ] Tool Visibility
- [ ] Agent Hidden Tools

### V6.9.0 - Integrated Acceptance Pack

Goal: combine audit, baseline, runtime, checkpoint, and preview evidence into a single acceptance package.

Verification items:

- [ ] Acceptance Run
- [ ] Acceptance JSON
- [ ] Acceptance Markdown
- [ ] Acceptance Audit
- [ ] Acceptance Runtime
- [ ] Acceptance Checkpoint
- [ ] Acceptance Preview
- [ ] Acceptance No Side Effects
- [ ] Acceptance Version
- [ ] Acceptance Export Paths

### V6.9.1 - Agent-first Product Surface

Goal: move the normal user flow toward a small-button AE Agent surface while keeping the full diagnostic tool wall behind DevTools.

Verification items:

- [ ] Agent-first default view
- [ ] Quick Run Agent
- [ ] Quick Init AE
- [ ] Quick Health
- [ ] Quick Overview
- [ ] Quick Preview
- [ ] Quick Checkpoint and History
- [ ] DevTools handoff
- [ ] Agent filter default
- [ ] Acceptance export readability

### V6.9.2 - Local Natural-language Intent Router

Goal: let common natural-language AE requests execute through existing safe handlers before falling back to the model/runtime path.

Verification items:

- [ ] Natural language Init AE
- [ ] Natural language Overview
- [ ] Natural language Layers
- [ ] Natural language Search
- [ ] Natural language Fonts
- [ ] Natural language Preview
- [ ] Natural language Checkpoint create/list
- [ ] Natural language Diagnostics
- [ ] Natural language Acceptance export
- [ ] Unknown request falls back to Agent runtime

### V6.9.3 - Local Agent Route Evidence Cards

Goal: make every local natural-language route visibly explain what the Agent understood and which local AE route it executed.

Verification items:

- [ ] Route card for Init AE
- [ ] Route card for Overview
- [ ] Route card for Layers
- [ ] Route card for Search
- [ ] Route card for Fonts
- [ ] Route card for Preview
- [ ] Route card for Checkpoint create/list
- [ ] Route card for Diagnostics
- [ ] Route card for Acceptance export
- [ ] Unknown request has no local route card

### V6.9.4 - Local Route Confidence Evidence

Goal: show confidence and matched terms for every local natural-language route.

Verification items:

- [ ] Init confidence evidence
- [ ] Overview confidence evidence
- [ ] Layers confidence evidence
- [ ] Search confidence evidence
- [ ] Preview confidence evidence
- [ ] Checkpoint create confidence evidence
- [ ] Checkpoint list confidence evidence
- [ ] Diagnostics confidence evidence
- [ ] Acceptance export confidence evidence
- [ ] Unknown request has no confidence card

### V6.9.5 - Guarded Natural-language Intents

Goal: block broad destructive natural-language requests and require explicit guarded UI/tool paths.

Verification items:

- [ ] Chinese checkpoint revert guard
- [ ] English checkpoint revert guard
- [ ] Chinese checkpoint prune guard
- [ ] English checkpoint prune guard
- [ ] Chinese script execution guard
- [ ] English script execution guard
- [ ] Chinese delete/remove guard
- [ ] English delete/remove guard
- [ ] Safe overview route still works
- [ ] Explicit guarded UI controls remain available

### V6.9.6 - Guard Guidance Paths

Goal: explain the safe explicit path when natural language is blocked by a guard.

Verification items:

- [ ] Revert guard required path
- [ ] Prune guard required path
- [ ] Script guard required path
- [ ] Delete guard required path
- [ ] English revert guidance
- [ ] English prune guidance
- [ ] English script guidance
- [ ] English delete guidance
- [ ] Blocked fallback remains
- [ ] Safe local route has no guard guidance

### V6.9.7 - Expanded Read-only Natural-language AE Intents

Goal: route common natural-language project inspection requests to existing read-only AE tools.

Verification items:

- [ ] Natural-language Comps
- [ ] Natural-language Footage
- [ ] Natural-language Missing Footage
- [ ] Natural-language Text Layers
- [ ] Natural-language Effects
- [ ] Natural-language Markers
- [ ] Natural-language Render Queue
- [ ] Natural-language Folders
- [ ] Natural-language Selection
- [ ] Natural-language Expressions

### V6.9.8 - Local Agent Route Sequence History

Goal: show in-panel route sequence numbers for local and guarded natural-language handling.

Verification items:

- [ ] First local route number
- [ ] Second local route number
- [ ] Guard route number
- [ ] Fonts route number
- [ ] Diagnostics route number
- [ ] Acceptance export route number
- [ ] Checkpoint create route number
- [ ] Checkpoint list route number
- [ ] Route number increments within session
- [ ] Route number resets after panel reload

### V6.9.9 - Natural-language Local Route History

Goal: let users ask for recent local Agent routing history from the chat surface.

Verification items:

- [ ] Empty route history
- [ ] History after overview
- [ ] History after guard
- [ ] English route history alias
- [ ] Route history intent card
- [ ] History includes createdAt
- [ ] History includes task preview
- [ ] History includes mode
- [ ] History retained within runtime
- [ ] History resets after reload

### V7.0.0 - Exportable Local Route History

Goal: export local/guarded Agent route history as machine-readable JSON evidence.

Verification items:

- [ ] Chinese export route history
- [ ] English export route history
- [ ] Export contains version
- [ ] Export contains generatedAt
- [ ] Export contains routes array
- [ ] Export after overview
- [ ] Export after guard
- [ ] Export JSON parses
- [ ] Export route card
- [ ] Export remains read-only

### V7.0.1 - Agent Surface Acceptance Coverage

Goal: include local Agent router, guarded router, and route history export in product surface acceptance.

Verification items:

- [ ] Surface acceptance local router
- [ ] Surface acceptance guarded router
- [ ] Surface acceptance route history export
- [ ] Acceptance Final surface pass
- [ ] Acceptance Pack surface pass
- [ ] Agent quick actions still pass
- [ ] Default agent filter still pass
- [ ] Missing handlers still zero
- [ ] Duplicate ids still zero
- [ ] Panel version V7.0.1

### V7.0.2 - Route History Count Metadata

Goal: expose count and max-route metadata in route history table and JSON export.

Verification items:

- [ ] Route history count header
- [ ] Empty history count
- [ ] Count increments
- [ ] Export count field
- [ ] Export maxRoutes field
- [ ] Count matches routes length
- [ ] Guard route counted
- [ ] Local route counted
- [ ] Version field V7.0.2
- [ ] Panel version V7.0.2

### V7.0.3 - Acceptance Pack Route-history Evidence

Goal: include local Agent route history metadata in the integrated acceptance package.

Verification items:

- [ ] Acceptance Pack localRoutes section
- [ ] Acceptance Pack routeHistory count
- [ ] Acceptance Pack maxRoutes
- [ ] Acceptance Pack version V7.0.3
- [ ] localRoutes section text
- [ ] Guard route appears in acceptance pack
- [ ] Read-only route appears in acceptance pack
- [ ] Acceptance Final still passes
- [ ] Acceptance JSON parses
- [ ] Panel version V7.0.3

### V7.0.4 - Agent One-click Verification

Goal: collapse scattered manual validation into one Agent-first verification path.

Manual validation should use:
- Path A: `AE > Window > Extensions > TaoAtom（重构ing） > Chat > Run Verification`
- Path B: `Chat > Copy Test Prompt`, then send the generated prompt or send `一键验收`

Expected evidence:
- `_agent_verification_log.json`
- `_agent_verification_log.txt`
- `_local_route_history.json`
- `_acceptance_pack.json`

Verification items:

- [ ] Run Verification one-click path
- [ ] Verification JSON export
- [ ] Verification TXT export
- [ ] Prompt copied and composer filled
- [ ] Chat `一键验收` route runs
- [ ] Guard probes blocked
- [ ] Route history includes `agent_verification`
- [ ] Missing handlers remain zero
- [ ] Duplicate ids remain zero
- [ ] Panel version V7.0.4

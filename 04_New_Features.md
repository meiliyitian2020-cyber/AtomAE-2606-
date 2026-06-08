# 新功能构思池 (Feature Backlog)

**说明：** 存放待定想法。所有功能必须先确认不包含授权、加密、试用、付费、席位、license、entitlement、trial、seat、payment 等商业化策略。

## 提交模板
- **功能名称：**
- **提交时间：**
- **描述：**
- **前置依赖检查：** [该功能依赖的模块是否已初始化？若无，禁止开发]
- **商业化排除检查：** [是否涉及授权/试用/付费/席位/加密？若是，禁止复刻]
- **预计影响模块：**
- **验证思路：**
- **状态：** [待评估]

---

## 功能列表

### Feature-001: CEP 壳与入口结构复刻
- **提交时间：** 2026-06-04 10:35
- **描述：** 对齐 Atom 3.3.2 的主面板、设置窗、dashboard、custom panel host 入口结构。
- **前置依赖检查：** 项目已初始化，可进入 Phase 1。
- **商业化排除检查：** 不涉及授权/试用/付费/席位/加密。
- **预计影响模块：** `CSXS/manifest.xml`、`index.html`、`settings.html`、`dashboard.html`、`custom-panel-host.html`、`assets/`。
- **验证思路：** XML 解析通过；所有入口引用文件存在；AE CEP 可打开页面。
- **状态：** [视觉注册验证通过 / 功能待验证]

### Feature-002: 多 Agent Runtime 复刻
- **提交时间：** 2026-06-04 10:35
- **描述：** 复刻竞品 Codex / Claude Code / OpenCode runtime 探测与调用能力，优先复用 Atom 3.3.2 随包 runtime。
- **前置依赖检查：** 依赖 Phase 1 入口结构和设置窗 runtime 区。
- **商业化排除检查：** 不迁移任何基于授权状态启停 runtime 的逻辑。
- **预计影响模块：** `app.js`、`assets/settings.js`、`prompts/`、runtime 设置持久化。
- **验证思路：** 分别输出三种 runtime 的路径、版本、可用性和失败原因。
- **状态：** [运行时探测已接入 / AE 功能待验证]

### Feature-003: Custom Panel Host
- **提交时间：** 2026-06-04 10:35
- **描述：** 复刻 Atom 3.3.2 的 custom panel slot host，用于独立扩展面板内容。
- **前置依赖检查：** 依赖 manifest slot 策略确认。
- **商业化排除检查：** 不迁移任何付费解锁或席位限制。
- **预计影响模块：** `CSXS/manifest.xml`、`custom-panel-host.html`、`assets/custom-panel-host.js`、`internal/custom-panels/atom-ui.css`。
- **验证思路：** 可通过 slot 参数打开不同 panel；空状态不报错。
- **状态：** [视觉注册验证通过 / 功能待验证]

### Feature-004: JSX 核心契约与检查点补齐
- **提交时间：** 2026-06-04 10:35
- **描述：** 对齐核心 JSX 加载序与函数契约，评估补齐 `atom_pruneCheckpoints`。
- **前置依赖检查：** 依赖现有 JSX 核心模块可加载。
- **商业化排除检查：** 不涉及商业化逻辑。
- **预计影响模块：** `jsx/Main.jsx`、`jsx/Checkpoints.jsx`、`jsx/Logger.jsx`、`jsx/JSON.jsx`。
- **验证思路：** `evalScript` 可调用 checkpoint 创建、列表、回退、清理能力。
- **状态：** [部分补齐 / AE 功能待验证]

### Feature-005: 非商业 UI/交互体验复刻
- **提交时间：** 2026-06-04 10:35
- **描述：** 复刻竞品主面板聊天优先、工具反馈、dashboard、音效/字体等非商业体验。
- **前置依赖检查：** 依赖 Phase 1/2 结构可运行。
- **商业化排除检查：** 清理所有登录、订阅、试用、license、seat 相关 UI 和状态。
- **预计影响模块：** 主面板 UI、设置窗 UI、dashboard UI、assets、fonts、audio。
- **验证思路：** 页面无商业化入口；基本操作状态清晰；资源加载无 404。
- **状态：** [待开发 / 下一阶段重点]
# Feature Addendum

## 2026-06-04 18:02 - Read-only AE project inspection tools
- Feature: Added read-only project inspection buttons and MCP tools for Comps, Footage, Missing Footage, Text Layers, Effect Usage, Markers, Render Queue, Project Folders, and Selected Layers.
- Scope check: These tools only enumerate AE project state and do not modify comps, layers, assets, checkpoints, payment state, licensing, trials, seats, or entitlement logic.
- Impacted modules: `jsx/ProjectTools.jsx`, `assets/main.js`, `assets/settings.js`, `app.js`.
- Local verification: `app.js`, `assets/main.js`, `assets/settings.js`, and `ProjectTools.jsx` syntax checks passed; AE host output remains pending real AE validation.
- Status: developed, pending AE verification.

## 2026-06-04 21:20 - V6.7.1 extended read-only diagnostics
- Feature: Added ten non-mutating AE project diagnostic tools: Stats, Layer Types, Precomps, Expr Errors, Disabled, Locked/Shy, 3D Scene, Parent/Matte, Audio, and Masks.
- Scope check: These tools only enumerate AE project state. They do not modify projects, comps, layers, assets, checkpoints, authorization, encryption, trial, payment, seats, licenses, or entitlements.
- Impacted modules: `jsx/ProjectTools.jsx`, `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`, JSX parse, and manifest XML/version checks.
- Status: developed, pending AE verification.

## 2026-06-04 21:45 - V6.7.2 project quality read-only diagnostics
- Feature: Added ten non-mutating AE project quality diagnostics: Nulls, Adjustments, Guides, Time Stretch, Blend Modes, Labels, Motion Blur, Collapse, Comments, and Paths.
- Scope check: These tools only enumerate AE project and layer state. They do not modify projects, comps, layers, assets, checkpoints, authorization, encryption, trial, payment, seats, licenses, or entitlements.
- Impacted modules: `jsx/ProjectTools.jsx`, `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`, JSX parse, and manifest XML/version checks.
- Status: developed, pending AE verification.

## 2026-06-04 22:10 - V6.7.3 footage dependency read-only diagnostics
- Feature: Added ten non-mutating AE footage/dependency diagnostics: Usage, Unused, Duplicates, Proxies, Sequences, Alpha, Comp Deps, Consumers, Sources, and Solids.
- Scope check: These tools only enumerate AE project references and interpretation metadata. They do not modify projects, comps, layers, assets, checkpoints, authorization, encryption, trial, payment, seats, licenses, or entitlements.
- Impacted modules: `jsx/ProjectTools.jsx`, `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`, JSX parse, and manifest XML/version checks.
- Status: developed, pending AE verification.

## 2026-06-04 23:10 - V6.7.4 timeline read-only diagnostics and quota monitor hardening
- Feature: Added ten non-mutating AE timeline/comp diagnostics: Comp Settings, Work Areas, Timing, Out Range, Time Remap, FPS, Resolutions, Durations, Nested Timing, and Bounds.
- Support tooling: Hardened `tools/codex_quota_continue_monitor.py` with flushed logs and `SELF_TEST=1` parser/window diagnostics.
- Scope check: Diagnostics only enumerate comp/layer timing and size state. The quota monitor only waits for quota reset and sends the configured continue text; it does not bypass quotas, rotate accounts, create credentials, or touch authorization/payment logic.
- Impacted modules: `jsx/ProjectTools.jsx`, `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`, `tools/codex_quota_continue_monitor.py`.
- Local verification: source and deployed AE extension copies passed `node --check`, JSX parse, manifest XML/version checks, and quota monitor Python self-test.
- Status: developed, pending AE verification.

## 2026-06-04 23:35 - V6.7.5 active comp focused read-only diagnostics
- Feature: Added ten active-composition focused diagnostics: Active Settings, Active Work, Active Timing, Active Switches, Active FX, Active Expr, Active Text, Active Masks, Active Sources, and Active Bounds.
- Scope check: These tools only read the active comp or explicit comp id. They do not modify projects, comps, layers, assets, checkpoints, authorization, encryption, trial, payment, seats, licenses, or entitlements.
- Impacted modules: `jsx/ProjectTools.jsx`, `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`, JSX parse, and manifest XML/version checks.
- Status: developed, pending AE verification.

## 2026-06-05 00:05 - V6.7.6 selected layer focused read-only diagnostics
- Feature: Added ten selected-layer focused diagnostics: Sel Summary, Sel Timing, Sel Switches, Sel FX, Sel Expr, Sel Text, Sel Masks, Sel Sources, Sel Bounds, and Sel Keys.
- Scope check: These tools only read selected layers in the active comp. They do not modify projects, comps, layers, assets, checkpoints, authorization, encryption, trial, payment, seats, licenses, or entitlements.
- Impacted modules: `jsx/ProjectTools.jsx`, `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`, JSX parse, and manifest XML/version checks.
- Status: developed, pending AE verification.

## 2026-06-05 00:30 - V6.7.7 tool output export and verification handoff utilities
- Feature: Added ten output utility controls: Copy Result, Export TXT, Export JSON, Export Visible, Clear Result, Runtime Log, Session JSON, Settings JSON, Checklist, and Tool Index.
- Scope check: These tools only copy or write local diagnostic/export files under `.tool-exports`. They do not modify AE projects, comps, layers, assets, checkpoints, authorization, encryption, trial, payment, seats, licenses, or entitlements.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`, JSX parse, and manifest XML/version checks.
- Status: developed, pending AE verification.

## 2026-06-05 01:00 - V6.7.8 naming hygiene read-only diagnostics
- Feature: Added ten naming/project organization diagnostics: Dup Comps, Dup Footage, Dup Layers, Long Items, Long Layers, Non-ASCII, Empty Names, Unused Comps, Single Layer, and Name Summary.
- Scope check: These tools only enumerate names and project organization hints. They do not rename, delete, modify, authorize, encrypt, trial-gate, charge, or change entitlements.
- Impacted modules: `jsx/ProjectTools.jsx`, `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`, JSX parse, and manifest XML/version checks.
- Status: developed, pending AE verification.

## 2026-06-05 01:30 - V6.7.9 tool panel filtering and navigation
- Feature: Added ten tool navigation checks: filter input, All, AE, Export, Active, Selected, Naming, Checkpoint, visible count, and empty-state handling.
- Scope check: This is front-end filtering only. It does not modify AE projects, comps, layers, assets, checkpoints, authorization, encryption, trial, payment, seats, licenses, or entitlements.
- Impacted modules: `assets/main.js`, `assets/main.css`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`, JSX parse, manifest XML/version checks, and filter UI wiring grep checks.
- Status: developed, pending AE verification.

## 2026-06-05 02:00 - V6.8.0 panel and tool health self-checks
- Feature: Added ten front-end self-check tools: Tool Health, Duplicate IDs, Missing Handlers, Hidden Tools, Tag Summary, Output Health, CEP Node, Bridge State, Export Dir, and Panel Version.
- Scope check: These tools only inspect panel DOM/runtime state and local export directory availability. They do not modify AE projects, comps, layers, assets, checkpoints, authorization, encryption, trial, payment, seats, licenses, or entitlements.
- Impacted modules: `assets/main.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`, JSX parse, manifest XML/version checks, and self-check UI wiring grep checks.
- Status: developed, pending AE verification.

## 2026-06-05 - Project Audit one-click diagnostics
- Feature: Added `Run All Diagnostics` to the main Tools panel and Settings runtime tools.
- Purpose: collapse most read-only Tools validation into one AE fixture workflow. The button runs all read-only project diagnostics and panel self-checks sequentially, records per-tool status/duration/output, and exports `.tool-exports/*_project_audit.json`, `.txt`, and `.md`.
- Safety boundary: it does not run destructive or state-changing actions such as checkpoint create/prune/revert, save project, run script, or preview rendering.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`.
- Local verification: source and deployed AE extension copies passed `node --check`; manifest version check passed; installed AE extension copy contains the new button and handler.
- Status: developed, AE fixture verification passed on 2026-06-05. Latest verified audit: `96/96 ok`, `errorCount=0`, selected keyframe scope retest passed.

## 2026-06-05 - V6.8.1 audit review tools
- Feature: Added ten Project Audit review tools: Latest Audit, Audit Summary, Audit Failures, Audit Coverage, Audit Selected, Audit Side Effects, Audit Text, Audit Timeline, Audit Media, and Audit Evidence.
- Purpose: let the panel read the latest `*_project_audit.json` and run semantic review checks without requiring manual JSON handoff.
- Safety boundary: these tools only read local `.tool-exports` files. They do not call AE, mutate projects, create/prune/revert checkpoints, save files, render previews, or touch authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`; JSX parse and manifest `ExtensionBundleVersion=6.8.1` checks passed; installed copy contains all ten audit review buttons and handlers.
- Status: developed, pending AE fixture verification.

## 2026-06-05 - V6.8.2 audit baseline compare
- Feature: Added ten baseline tools: Save Baseline, Baseline Summary, Compare Baseline, Count Drift, Coverage Drift, Selected Drift, Error Drift, Export Diff, Baseline Path, and Baseline Reset Guard.
- Purpose: allow a known-good Project Audit JSON to become a local baseline and compare later runs against it.
- Safety boundary: these tools only read/write local `.tool-exports` baseline/diff files. There is no delete/reset action, no AE mutation, no checkpoint mutation, and no authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`; JSX parse and manifest `ExtensionBundleVersion=6.8.2` checks passed; installed copy contains the baseline buttons and handlers.
- Status: developed, pending AE fixture verification.

## 2026-06-05 - V6.8.3 fixture builder helpers
- Feature: Added ten fixture helper tools: Fixture Checklist, Fixture Gaps, Fixture Text, Fixture Media, Fixture Timeline, Fixture Scene, Fixture Selection, Fixture Naming, Fixture Risks, and Export Fixture Plan.
- Purpose: convert the latest Project Audit export into focused verification slices so one fixture project can be checked quickly and repeatedly.
- Safety boundary: these tools only read the latest audit export and optionally write a local `.tool-exports/*_fixture_plan.md` file. They do not modify AE projects, comps, layers, assets, checkpoints, authorization, encryption, trial, payment, seats, licenses, or entitlements.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`; JSX parse and manifest `ExtensionBundleVersion=6.8.3` checks passed; installed copy contains the fixture helper buttons and handlers.
- Status: developed, pending AE fixture verification.

## 2026-06-05 - V6.8.4 tool registry hardening
- Feature: Added ten tool registry checks: Registry Overview, Registry Buttons, Registry Handlers, Registry Unbound, Registry Tags, Registry Groups, Registry Mirror, Registry Duplicates, Registry Filter Map, and Export Registry.
- Purpose: make panel button registration, handler coverage, tags, groups, duplicate ids, and filter visibility auditable from the panel.
- Safety boundary: these tools only inspect the current panel DOM and optionally write a local `.tool-exports/*_tool_registry.json` file. They do not modify AE projects, comps, layers, assets, checkpoints, authorization, encryption, trial, payment, seats, licenses, or entitlements.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`; JSX parse and manifest `ExtensionBundleVersion=6.8.4` checks passed; installed copy contains the registry buttons and handlers.
- Status: developed, pending AE fixture verification.

## 2026-06-05 - V6.8.5 agent tool routing prep
- Feature: Added ten Agent route checks: Route Overview, Route Tools, Route Readonly, Route Write Guard, Route Args, Route Init, Route Checkpoints, Route Preview, Route Smoke, and Export Route Map.
- Purpose: expose MCP tool routing, required arguments, initialization contract, checkpoint guardrails, and preview routes in a panel-readable form before deeper Agent integration.
- Safety boundary: these tools only read the in-panel MCP tool list and optionally write a local `.tool-exports/*_agent_route_map.json` file. They do not call MCP tools, mutate AE projects, alter checkpoints, or add authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`; JSX parse and manifest `ExtensionBundleVersion=6.8.5` checks passed; installed copy contains the route buttons and handlers.
- Status: developed, pending AE fixture verification.

## 2026-06-05 - V6.8.6 checkpoint UX hardening
- Feature: Added ten checkpoint UX checks: Checkpoint UX, Checkpoint Timeline, Checkpoint Pending, Checkpoint Inputs, Checkpoint Manifest View, Checkpoint Manifest Rows, Checkpoint Explicit Guard, Checkpoint Route Guard, Checkpoint Smoke, and Export Checkpoint State.
- Purpose: make checkpoint session state, footer timeline, pending rewind state, manifest rendering, explicit id guards, and route requirements inspectable without mutating the AE project.
- Safety boundary: these tools only read panel/session state, current inputs, manifest DOM, and route metadata, and optionally write a local `.tool-exports/*_checkpoint_state.json` file. They do not create, delete, revert, modify checkpoints, mutate AE projects, or add authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`; JSX parse and manifest `ExtensionBundleVersion=6.8.6` checks passed; installed copy contains the checkpoint UX buttons and handlers.
- Status: developed, pending AE fixture verification.

## 2026-06-05 - V6.8.7 preview evidence handoff
- Feature: Added ten preview evidence tools: Preview Evidence, Preview Files, Preview Latest, Preview Images, Preview JSON, Preview Pairs, Preview Size, Preview Missing, Preview Handoff, and Export Preview Evidence.
- Purpose: turn preview exports into a file evidence checklist for visual validation handoff.
- Safety boundary: these tools only read local `.tool-exports` preview/image/json files and optionally write a local `.tool-exports/*_preview_evidence.json` file. They do not render frames, mutate AE projects, alter checkpoints, or add authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`; JSX parse and manifest `ExtensionBundleVersion=6.8.7` checks passed; installed copy contains the preview evidence buttons and handlers.
- Status: developed, pending AE fixture verification.

## 2026-06-05 - V6.8.8 runtime diagnostics handoff
- Feature: Added ten runtime evidence tools: Runtime Overview, Runtime Detection, Runtime Models, Runtime MCP, Runtime Bridge, Runtime Session, Runtime Paths, Runtime Log Tail, Runtime Smoke, and Export Runtime Evidence.
- Purpose: gather local runtime, MCP, bridge, model health, session runtime state, and log evidence into a panel-readable handoff.
- Safety boundary: these tools only read local runtime state, cached detection, MCP metadata, bridge state, and runtime logs, and optionally write a local `.tool-exports/*_runtime_evidence.json` file. They do not start paid flows, alter authorization/trial/payment/license/seat/entitlement logic, or mutate AE projects.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`; JSX parse and manifest `ExtensionBundleVersion=6.8.8` checks passed; installed copy contains the runtime evidence buttons and handlers.
- Status: developed, pending AE fixture verification.

## 2026-06-05 - V6.8.9 product surface cleanup checks
- Feature: Added ten product surface checks: Surface Overview, Surface Categories, Surface Labels, Surface Long Labels, Surface Duplicate Labels, Surface Filters, Surface Primary Flow, Surface Hidden, Surface Acceptance, and Export Surface Report.
- Purpose: make the expanding Tools surface auditable for labels, categories, filter coverage, primary workflow presence, hidden controls, duplicate labels, and acceptance readiness.
- Safety boundary: these tools only inspect the current panel DOM and optionally write a local `.tool-exports/*_surface_report.json` file. They do not mutate AE projects, alter checkpoints, or add authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`; JSX parse and manifest `ExtensionBundleVersion=6.8.9` checks passed; installed copy contains the product surface buttons and handlers.
- Status: developed, pending AE fixture verification.

## 2026-06-05 - V6.9.0 integrated acceptance pack
- Feature: Added ten integrated acceptance tools: Acceptance Overview, Acceptance Audit, Acceptance Fixture, Acceptance Runtime, Acceptance Registry, Acceptance Routes, Acceptance Checkpoints, Acceptance Preview, Acceptance Final, and Export Acceptance Pack.
- Purpose: aggregate the audit, fixture, runtime, registry, route, checkpoint, preview, and surface evidence into a single acceptance workflow.
- Safety boundary: these tools only aggregate existing read-only reports and optionally write a local `.tool-exports/*_acceptance_pack.json` file. They do not mutate AE projects, alter checkpoints, or add authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `app.js`, `CSXS/manifest.xml`.
- Local verification: source and deployed AE extension copies passed `node --check`; JSX parse and manifest `ExtensionBundleVersion=6.9.0` checks passed; installed copy contains the integrated acceptance buttons and handlers.
- Status: developed, pending AE fixture verification.

## 2026-06-05 14:44 - V6.9.1 agent-first product surface
- Feature: Added a Chat-view Agent quick action rail with ten primary actions: Run Agent, Init AE, Health, Overview, Preview, Checkpoint, History, Diagnostics, Acceptance, and Export Pack.
- Product direction: The default user-facing shape is now AE Agent first. The large tool surface remains available as DevTools for diagnostics and development evidence rather than the normal user flow.
- Safety boundary: Quick actions mirror existing, already-tested handlers. No new authorization, encryption, trial, payment, license, seat, or entitlement logic was added.
- Export hardening: Human-readable `.txt` and `.md` tool exports now include UTF-8 BOM for Windows-friendly Chinese path rendering; JSON exports remain standard UTF-8.
- Impacted modules: `assets/main.js`, `assets/main.css`, `assets/atom-workflow.js`, `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`.
- Local verification: `node --check` passed for `app.js`, `assets/main.js`, and `assets/atom-workflow.js`; manifest version reads `6.9.1`; static DOM check found 10 quick actions, 10 mirror bindings, and 0 duplicate ids.
- Status: developed, pending AE verification.

## 2026-06-05 14:52 - V6.9.2 local natural-language intent router
- Feature: Added a local Agent intent preflight inside `runAgentWorkflow()` for common AE requests before falling back to external model/runtime flow.
- Covered local intents: DevTools, runtime health, Init AE, Overview, Layers, Search, Fonts, Preview, Create Checkpoint, List Checkpoints, Run Diagnostics, Acceptance Final, and Export Acceptance Pack.
- Product direction: This moves TaoAtom closer to the ordinary-user AE Agent shape: users can type natural language and trigger common AE operations without hunting through the diagnostic tool wall.
- Safety boundary: No authorization, encryption, trial, payment, license, seat, or entitlement logic was added. Revert/prune/run-script are intentionally not routed through broad natural language in this version.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: `node --check` passed for source and deployed `app.js`; static scan found 13 local intent detections, matching execute branches, and the preflight hook inside `runAgentWorkflow()`.
- Status: developed, pending AE verification.

## 2026-06-05 14:55 - V6.9.3 local Agent route evidence cards
- Feature: Wrapped local natural-language intent results in a consistent Agent route output block.
- Output contract: Local intent results now show `Agent route` metadata with Mode, Intent, Label, Fallback, and Task, followed by a `Tool output` block containing the underlying AE/tool result.
- Product direction: This makes the panel behave more like an Agent surface: users can see what the Agent understood and which AE route it used.
- Safety boundary: Output wrapping only changes display/traceability. It does not add authorization, encryption, trial, payment, license, seat, entitlement, destructive checkpoint prune/revert, or run-script routing.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: source and deployed `app.js` passed `node --check`; static scan confirmed `Agent route`, `Fallback`, and `local_intent` output markers.
- Status: developed, pending AE verification.

## 2026-06-05 15:01 - V6.9.4 local route confidence evidence
- Feature: Local Agent route cards now include `Confidence` and `Matched` fields derived from the matched natural-language terms.
- Product direction: Users can see why TaoAtom chose a local AE route instead of wondering whether the model guessed or a button was silently clicked.
- Safety boundary: This is trace metadata only. It does not add destructive natural-language actions, checkpoint revert/prune routing, run-script routing, or any authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: source and deployed `app.js` passed `node --check`; manifest version reads `6.9.4`; static scan confirmed `Confidence`, `Matched`, and `enrichLocalAgentIntent`.
- Status: developed, pending AE verification.

## 2026-06-05 15:04 - V6.9.5 guarded natural-language intents
- Feature: Added a guard preflight for destructive or explicit-confirmation natural-language requests: checkpoint revert, checkpoint prune, ExtendScript execution, and delete/remove operations.
- Product direction: Ordinary users can type freely, but TaoAtom will not silently execute high-risk operations from broad natural language.
- Safety boundary: Guarded intents produce an `Agent guard` block with `Fallback: blocked`. They do not execute revert, prune, script, delete, authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: source and deployed `app.js` passed `node --check`; manifest version reads `6.9.5`; static scan confirmed `detectGuardedAgentIntent`, `guarded_intent`, and blocked fallback output.
- Status: developed, pending AE verification.

## 2026-06-05 15:06 - V6.9.6 guard guidance paths
- Feature: Guarded natural-language intent cards now include `Required path` guidance for the safe explicit UI/control flow.
- Product direction: Users are blocked from broad destructive text, but they are told how to proceed safely.
- Safety boundary: Guidance is display-only. It does not execute revert, prune, script, delete, authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: source and deployed `app.js` passed `node --check`; manifest version reads `6.9.6`; static scan confirmed `guardedIntentGuidance` and `Required path`.
- Status: developed, pending AE verification.

## 2026-06-05 15:09 - V6.9.7 expanded read-only natural-language AE intents
- Feature: Expanded local natural-language routing to common read-only AE project queries: compositions, footage, missing footage, text layers, effects, markers, render queue, folders, selected layers, and active comp expressions.
- Product direction: Users can ask for common project facts in ordinary language without opening DevTools or searching the tool wall.
- Safety boundary: Added routes are read-only bridge calls. They do not mutate projects, layers, checkpoints, authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: source and deployed `app.js` passed `node --check`; manifest version reads `6.9.7`; static scan found 27 intent ids and no missing execute branches.
- Status: developed, pending AE verification.

## 2026-06-05 15:11 - V6.9.8 local Agent route sequence history
- Feature: Local and guarded Agent route cards now include a panel-runtime `Route #` sequence number.
- Product direction: Users can verify the Agent is handling a sequence of natural-language requests in order, instead of seeing isolated button-like outputs.
- Safety boundary: The route history is in-memory trace metadata only. It does not persist sensitive data, mutate AE projects, or add authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: source and deployed `app.js` passed `node --check`; manifest version reads `6.9.8`; static scan confirmed `localAgentRouteHistory`, `recordLocalAgentRoute`, and `Route #`.
- Status: developed, pending AE verification.

## 2026-06-05 15:13 - V6.9.9 natural-language local route history
- Feature: Added a `route_history` natural-language intent and local route history output table.
- Product direction: Users can ask what TaoAtom just routed locally, improving transparency for Agent behavior.
- Safety boundary: The route history is in-memory and read-only. It does not persist sensitive data, mutate AE projects, or add authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: source and deployed `app.js` passed `node --check`; manifest version reads `6.9.9`; static scan confirmed `route_history`, `localAgentRouteHistoryText`, and no missing execute branches.
- Status: developed, pending AE verification.

## 2026-06-05 15:15 - V7.0.0 exportable local route history
- Feature: Added `export_route_history` natural-language intent, writing `_local_route_history.json` under `.tool-exports`.
- Product direction: The Agent surface now has a machine-readable trace export for local/guarded routing behavior.
- Safety boundary: Export is read-only local JSON evidence. It does not mutate AE projects, alter checkpoints, execute scripts, or add authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: source and deployed `app.js` passed `node --check`; manifest version reads `7.0.0`; static scan confirmed `export_route_history`, `exportLocalAgentRouteHistoryText`, and no missing execute branches.
- Status: developed, pending AE verification.

## 2026-06-05 15:17 - V7.0.1 Agent surface acceptance coverage
- Feature: Product surface acceptance now checks local intent router, guarded intent router, and route history export availability.
- Product direction: Acceptance now covers the actual AE Agent user flow, not only DevTools button health.
- Safety boundary: Acceptance checks are read-only. They do not mutate AE projects, checkpoints, scripts, authorization, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: source and deployed `app.js` passed `node --check`; manifest version reads `7.0.1`; static scan confirmed local/guard/export acceptance markers.
- Status: developed, pending AE verification.

## 2026-06-05 15:19 - V7.0.2 route history count metadata
- Feature: Route history table and JSON export now expose count/max metadata.
- Product direction: Route history is easier to validate and reason about as a bounded 50-item runtime window.
- Safety boundary: Metadata is read-only trace evidence. It does not mutate AE projects, checkpoints, scripts, authorization, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: source and deployed `app.js` passed `node --check`; manifest version reads `7.0.2`; static scan confirmed count, maxRoutes, and history header metadata.
- Status: developed, pending AE verification.

## 2026-06-05 15:21 - V7.0.3 acceptance pack route-history evidence
- Feature: Acceptance Pack export now includes top-level routeHistory metadata and a `localRoutes` section summarizing the current local/guarded Agent route history.
- Product direction: A single acceptance export now covers diagnostics, runtime, surface, checkpoint/preview evidence, and Agent routing trace.
- Safety boundary: This is read-only evidence aggregation. It does not mutate AE projects, checkpoints, scripts, authorization, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Local verification: source and deployed `app.js` passed `node --check`; manifest version reads `7.0.3`; static scan confirmed localRoutes section and routeHistory metadata.
- Status: developed, pending AE verification.

## 2026-06-05 22:55 - V7.0.4 Agent one-click verification
- Feature: Added Chat-surface `Run Verification` and `Copy Test Prompt` controls.
- Feature: Added an `agent_verification` natural-language route, triggered by `一键验收`, `完整验收`, `自动验收`, `agent verification`, `agent self test`, or `run verification`.
- Feature: The verification suite runs panel version, AE bridge init, runtime smoke, project overview, Run All Diagnostics, Surface Acceptance, Acceptance Final, guarded natural-language smoke, route history export, and Acceptance Pack export in one flow.
- Feature: Verification writes `_agent_verification_log.json` and `_agent_verification_log.txt` under `.tool-exports`.
- Product direction: Manual AE validation now has one ordinary-user Agent path instead of many scattered DevTools button clicks and repeated Chat messages.
- Safety boundary: The suite is read/diagnostic/export only. It explicitly checks that delete, run-script, prune, and revert natural-language probes are guarded and blocked. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `assets/main.js`, `assets/main.css`, `CSXS/manifest.xml`, `03_Context_Snapshot.md`, `04_New_Features.md`.
- Status: developed, pending AE verification.

## 2026-06-07 13:20 - V7.0.5 Agent run transcript
- Feature: Added a session-level `agentTranscript` model for real Agent runs.
- Feature: MCP tool call/result/error events now append into the active session transcript through the existing tool trace path.
- Feature: Codex / Claude / OpenCode runtime stream events are normalized into transcript events.
- Feature: Each Agent run exports `_agent_run_transcript.json` with runtime id, model id, MCP URL, tool call count, first tool name, `initialize_session` first-tool status, runtime events, and final response preview.
- Product direction: This directly supports the AE Agent platform target: Chat runs now leave auditable evidence instead of relying only on visible final text or scattered runtime logs.
- Safety boundary: Transcript capture is read-only evidence. It does not mutate AE projects, checkpoints, authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`.
- Local verification: `node --check TaoAtom/app.js` passed; manifest version reads `7.0.5`; static scan confirmed `agentTranscript`, `_agent_run_transcript.json`, `runtimeEvents`, and `initializedFirst` markers.
- Status: developed, pending AE runtime verification.

## 2026-06-07 13:28 - V7.0.5 built-in Agent skills
- Feature: Added default TaoAtom skills for Project Organizer, Text Layout, Layer Naming, Comp Diagnostics, and Render Preflight.
- Product direction: The Agent now has reusable AE workflow guidance available by default, bringing the product closer to a normal-user AE Agent rather than a blank tool shell.
- Safety boundary: Built-in skills are prompt/context guidance only. They do not mutate AE projects by themselves, do not override user skills, and do not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `01_Project_Plan.md`, `04_New_Features.md`.
- Local verification: `node --check TaoAtom/app.js` passed; static scan confirmed `defaultTaoAtomSkills`, `ensureDefaultTaoAtomSkills`, and all five built-in skill ids.
- Status: developed, pending AE runtime verification.

## 2026-06-07 13:35 - V7.0.5 custom panel schema/actions
- Feature: Added custom panel schema storage under `.custom-panels/slot-N.json`.
- Feature: Added MCP tools `save_custom_panel_schema` and `list_custom_panels` so the Agent can create and inspect simple custom panel slot manifests.
- Feature: `custom-panel-host.js` now loads the slot schema at boot, renders title/body/actions, and dispatches action events back to TaoAtom.
- Feature: The main panel listens for `com.taoatom.customPanel.action` and routes panel actions through MCP tool calls.
- Product direction: Custom panels now move from visual placeholder slots toward Agent-generated project controls.
- Safety boundary: Custom panel schema/actions use existing MCP tool contracts. Destructive tools still require their schema-mandated explicit arguments. No authorization, encryption, trial, payment, license, seat, or entitlement logic was added.
- Impacted modules: `app.js`, `assets/custom-panel-host.js`, `01_Project_Plan.md`, `04_New_Features.md`.
- Local verification: `node --check TaoAtom/app.js` and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed schema tools, host loader, action dispatch, and main-panel action listener.
- Status: developed, pending AE verification.

## 2026-06-07 13:40 - V7.0.5 audio inventory adapter
- Feature: Added MCP tool `analyze_audio_layers`.
- Product direction: Gives the Agent an audio-specific inventory summary without forcing the user into DevTools.
- Safety boundary: This is read-only AE inventory analysis. It does not decode waveforms, mutate AE projects, import assets, alter checkpoints, or add authorization/trial/payment/license/seat/entitlement logic.
- Impacted modules: `app.js`, `01_Project_Plan.md`, `04_New_Features.md`.
- Local verification: `node --check TaoAtom/app.js` passed; static scan confirmed `analyze_audio_layers` and `Audio analysis summary`.
- Status: developed, pending AE verification.

## 2026-06-07 14:20 - V7.0.6 Agent-first read reports
- Feature: Added `wrapAgentReport` for Agent-facing AE read tools.
- Feature: Core read tools now return a short summary with status, line count, headline, complete code block, and optional next-check hints while preserving the full raw AE output.
- Product direction: Moves TaoAtom away from a scattered Tools wall and toward a normal-user AE Agent where Chat can reliably consume project state, selected layers, text, effects, keyframes, expressions, footage, and active-comp details before deciding edits.
- Safety boundary: This is read-only response formatting and Agent context improvement. It does not mutate AE projects, alter checkpoints, execute scripts, or add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`.
- Local verification: `node --check TaoAtom/app.js` and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.0.6"`, manifest `ExtensionBundleVersion="7.0.6"`, `wrapAgentReport`, and Agent-first read tool mappings.
- Status: developed, pending AE runtime verification.

## 2026-06-07 14:35 - V7.0.7 destructive script guard
- Feature: Added `validateRunExtendScriptArgs` to block destructive ExtendScript removal unless the tool call includes `confirmDestructive=true` plus explicit `targetLayerIds` or `targetItemIds`.
- Feature: Expanded the `run_extendscript` MCP schema with `intentSummary`, `targetLayerIds`, `targetItemIds`, and `confirmDestructive`.
- Feature: `run_extendscript` results now include an `Agent 执行保护` block showing whether the script was destructive, which explicit target ids were used, and the intent summary.
- Feature: Codex / Claude / OpenCode system prompts now describe the same destructive-script contract.
- Product direction: Natural-language editing remains real Agent work, but broad “delete/remove” requests cannot silently become scope-less project mutations.
- Safety boundary: This is AE project mutation guard logic only. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `prompts/codex-system.md`, `prompts/claude-system.md`, `prompts/opencode-system.md`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`.
- Local verification: `node --check TaoAtom/app.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.0.7"`, manifest `ExtensionBundleVersion="7.0.7"`, `validateRunExtendScriptArgs`, `confirmDestructive`, `targetLayerIds`, `targetItemIds`, `Agent 执行保护`, and matching prompt markers in Codex / Claude / OpenCode.
- Status: developed, pending AE runtime verification.

## 2026-06-07 14:50 - V7.0.8 post-run preview evidence
- Feature: `run_extendscript` now attempts `preview_frames` by default after a script run and attaches preview summary plus inline image content to the tool result.
- Feature: Added `previewAfter` and `previewArgs` to the `run_extendscript` MCP schema; `previewAfter:false` can explicitly skip preview for non-visual utility scripts.
- Feature: Preview failure is captured as structured `previewAfter` evidence instead of being hidden behind a false success.
- Product direction: Natural-language AE edits now have a stronger execute-then-see loop, closer to the target AE Agent experience where the user can judge the result visually.
- Safety boundary: This adds visual evidence collection after AE mutations. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`.
- Local verification: `node --check TaoAtom/app.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.0.8"`, manifest `ExtensionBundleVersion="7.0.8"`, `appendPreviewEvidenceToOutput`, `previewAfter`, `previewArgs`, and `执行后预览`.
- Status: developed, pending AE runtime verification.

## 2026-06-07 15:20 - V7.0.9 runtime transparency and chat stability
- Feature: Added a main-panel Runtime drawer showing the selected Codex / Claude / OpenCode provider, model id, effective base URL, and effective API key with masked secrets.
- Feature: Runtime drawer can switch provider/model and save provider-specific `modelId`, `baseUrl`, and `apiKey`; saved base URL / key are injected into the spawned CLI environment.
- Feature: Runtime Models output now includes masked model/base URL/API key source details for all three providers.
- Feature: Health checks are now manual-first with an in-flight lock and short cooldown. Model switching and panel startup no longer auto-trigger repeated health loops.
- Feature: Latest user message is sticky at the top of Chat with bounded height; assistant/tool cards stay compact and scroll internally when expanded.
- Product direction: Gives users visibility into which local runtime/provider configuration TaoAtom is actually launching while keeping the Chat surface stable for normal Agent work.
- Safety boundary: API keys are never displayed in plaintext; only masked first/last characters are shown. No authorization, encryption, trial, payment, license, seat, or entitlement logic was added.
- Impacted modules: `app.js`, `assets/main.js`, `assets/main.css`, `CSXS/manifest.xml`, `04_New_Features.md`.
- Local verification: `node --check TaoAtom/app.js`, `node --check TaoAtom/assets/main.js`, and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.0.9"`, manifest `ExtensionBundleVersion="7.0.9"`, `runtimeConfigToggleBtn`, `runtimeProviders`, `applyRuntimeProviderEnv`, `healthCheckInFlight`, `is-latest-user`, and `runtime-config-drawer`.
- Status: developed, pending AE runtime verification.

## 2026-06-07 15:45 - V7.1.0 unified runtime events and local asset import
- Feature: Added unified runtime transcript events across Codex / Claude / OpenCode: `runtime_session_started`, `runtime_turn_started`, `runtime_tool_call_started`, `runtime_tool_call_completed`, `runtime_message`, `runtime_turn_completed`, and `runtime_error`.
- Feature: Agent transcript export now includes top-level `unifiedRuntimeEventCounts`, and the visible transcript summary shows unified tool/message/error counts.
- Feature: Added JSX helper `atom_importLocalAssets` and MCP tool `import_local_assets` for explicit local image/audio/video/footage paths.
- Feature: Codex / Claude / OpenCode prompts now mention `import_local_assets` so the Agent can import user-provided local media without requiring generated images.
- Product direction: Improves the real Agent audit chain and closes more of the optional media workflow without adding another ordinary-user button wall.
- Safety boundary: Local asset import requires explicit file paths and uses AE-supported ImportOptions. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `jsx/ImageImport.jsx`, `prompts/codex-system.md`, `prompts/claude-system.md`, `prompts/opencode-system.md`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`.
- Local verification: `node --check TaoAtom/app.js` and `node --check TaoAtom/assets/main.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.1.0"`, manifest `ExtensionBundleVersion="7.1.0"`, `recordUnifiedRuntimeEvent`, `unifiedRuntimeEventCounts`, unified runtime event markers, `atom_importLocalAssets`, and `import_local_assets` prompt/tool markers.
- Status: developed, pending AE runtime verification.

## 2026-06-07 16:05 - V7.1.1 custom panel open and live refresh
- Feature: Added MCP tool `open_custom_panel_slot` so the Agent can request opening a registered TaoAtom custom panel slot after saving a schema.
- Feature: Saving a custom panel schema dispatches `com.taoatom.customPanel.schemaChanged`; already-open custom panel hosts listen for it and reload their slot schema.
- Feature: Codex / Claude / OpenCode prompts now mention the custom panel schema/list/open tool chain.
- Product direction: Custom panels now support the expected Agent flow: generate schema, open slot, click project-specific actions, and route actions back through MCP.
- Safety boundary: This only opens registered TaoAtom custom panel slots and dispatches local CEP events. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `assets/custom-panel-host.js`, `prompts/codex-system.md`, `prompts/claude-system.md`, `prompts/opencode-system.md`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`.
- Local verification: `node --check TaoAtom/app.js` and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.1.1"`, manifest `ExtensionBundleVersion="7.1.1"`, `open_custom_panel_slot`, `openCustomPanelSlot`, `schemaChanged`, and `dispatchCustomPanelSchemaChanged`.
- Status: developed, pending AE runtime verification.

## 2026-06-07 16:25 - V7.1.2 Agent edit recipes
- Feature: Added MCP tool `get_ae_edit_recipe` so Codex / Claude / OpenCode can read a consistent safe workflow before writing ExtendScript for text, color, shape, effect, transform, keyframe, or selected-layer edits.
- Feature: Codex / Claude / OpenCode system prompts now instruct the Agent to use the edit recipe when the mutation shape is unfamiliar or risky.
- Feature: Added `docs/VALIDATION_V7.1.2_AGENT_EDIT_CUSTOM_PANEL.md`, a 10-item manual validation checklist covering Runtime visibility, edit recipes, selected-layer edits, visual preview evidence, destructive-request guard, custom panel open, live refresh, and action routing.
- Product direction: Moves the product closer to the intended AE Agent shape: natural language first, minimal ordinary-user buttons, tool calls and preview evidence behind the scenes.
- Safety boundary: Edit recipes are read-only guidance and do not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `prompts/codex-system.md`, `prompts/claude-system.md`, `prompts/opencode-system.md`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`, `docs/VALIDATION_V7.1.2_AGENT_EDIT_CUSTOM_PANEL.md`.
- Local verification: `node --check TaoAtom/app.js` and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.1.2"`, manifest `ExtensionBundleVersion="7.1.2"`, `get_ae_edit_recipe`, `buildAeEditRecipe`, `open_custom_panel_slot`, and `schemaChanged`.
- Status: developed, pending AE runtime verification.

## 2026-06-07 16:45 - V7.1.3 selected edit context
- Feature: Added MCP tool `selected_edit_context`, which aggregates selected layers, selected summary, text, effects, bounds, keyframes, timing, and switch state into one read-only Agent context.
- Feature: Codex / Claude / OpenCode system prompts now instruct the Agent to call `selected_edit_context` when the user refers to selected layers and a mutation may follow.
- Feature: Added `docs/VALIDATION_V7.1.3_SELECTED_EDIT_CONTEXT.md`, a 10-item manual validation checklist focused on selected-layer natural-language edits.
- Product direction: Reduces scattered tool calls and makes selected-layer edits closer to a real AE Agent flow: inspect selected targets, mutate only explicit ids, then verify visually.
- Safety boundary: `selected_edit_context` is read-only and does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `prompts/codex-system.md`, `prompts/claude-system.md`, `prompts/opencode-system.md`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`, `docs/VALIDATION_V7.1.3_SELECTED_EDIT_CONTEXT.md`.
- Local verification: `node --check TaoAtom/app.js`, `node --check TaoAtom/assets/main.js`, and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.1.3"`, manifest `ExtensionBundleVersion="7.1.3"`, `selectedEditContext`, and `selected_edit_context` prompt/tool markers.
- Status: developed, pending AE runtime verification.

## 2026-06-07 17:05 - V7.1.4 Agent evidence gate
- Feature: Added Agent completion evidence analysis. AE-specific runs without MCP tool calls, or mutation-like runs without `run_extendscript`, checkpoint, or preview evidence, are marked `needs_verification`.
- Feature: Agent transcripts now persist an `evidence` object and the visible transcript summary shows Evidence status.
- Feature: Added a visible runtime notice, `Agent evidence verified` or `Agent evidence needs verification`, after each Agent run.
- Feature: Chinese AE intent detection now includes natural phrases such as `选中`, `文字层`, `形状层`, `预合成`, `蒙版`, `遮罩`, `父子级`, `预览`, and `检查点`, reducing accidental lightweight chat routing.
- Product direction: Prevents fast, text-only Agent replies from being treated as real AE completion when the operation did not leave tool, checkpoint, or preview evidence.
- Safety boundary: This is evidence auditing only. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`, `docs/VALIDATION_V7.1.4_AGENT_EVIDENCE_GATE.md`.
- Local verification: `node --check TaoAtom/app.js`, `node --check TaoAtom/assets/main.js`, and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.1.4"`, manifest `ExtensionBundleVersion="7.1.4"`, `analyzeAgentRunEvidence`, `buildAgentEvidenceOutput`, `needs_verification`, and the expanded Chinese AE intent markers.
- Status: developed, pending AE runtime verification.

## 2026-06-07 17:25 - V7.1.5 Agent prompt envelope export
- Feature: Added `exportAgentPromptEnvelope`, which writes each Agent run's actual system prompt and final runtime prompt to Markdown and JSON before sending it to Codex / Claude / OpenCode.
- Feature: Agent transcript now persists `promptEnvelopePath` and `promptEnvelopeJsonPath`, and the visible transcript summary shows `Prompt envelope`.
- Feature: Chat receives an `Agent prompt envelope exported` runtime notice with Markdown path, JSON path, and prompt character count.
- Product direction: Makes the prompt wrapper auditable so fast or incorrect Agent behavior can be compared against the exact prompt actually sent, rather than guessed from UI state.
- Safety boundary: Prompt envelope export records local prompt/debug evidence only. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`, `docs/VALIDATION_V7.1.5_PROMPT_ENVELOPE.md`.
- Local verification: `node --check TaoAtom/app.js`, `node --check TaoAtom/assets/main.js`, and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.1.5"`, manifest `ExtensionBundleVersion="7.1.5"`, `exportAgentPromptEnvelope`, `promptEnvelopePath`, `promptEnvelopeJsonPath`, and `Agent prompt envelope exported`.
- Status: developed, pending AE runtime verification.

## 2026-06-07 17:40 - V7.1.6 run-scoped checkpoint evidence
- Feature: Agent evidence gate now treats checkpoint evidence as run-scoped. Old session `activeId` no longer satisfies the checkpoint requirement for a new mutation-like run.
- Feature: Evidence output now includes `Run checkpoint ids`, listing checkpoint ids observed from the current run's `run_extendscript` result.
- Product direction: Makes the evidence gate harder to fool accidentally. A fast or incomplete run cannot borrow an old checkpoint and appear verified.
- Safety boundary: This is evidence auditing only. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`, `docs/VALIDATION_V7.1.6_RUN_SCOPED_EVIDENCE.md`.
- Local verification: `node --check TaoAtom/app.js`, `node --check TaoAtom/assets/main.js`, and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.1.6"`, manifest `ExtensionBundleVersion="7.1.6"`, `checkpointIds`, `Run checkpoint ids`, and `hasCheckpoint = false`.
- Status: developed, pending AE runtime verification.

## 2026-06-08 10:20 - V7.1.7 health/performance caching
- Feature: Health check logic is now cache-first. A healthy/warning model health result is reused for 5 minutes unless the user clicks Health/Detect with force refresh.
- Feature: Local runtime command/path/version detection is cached for 10 minutes and reused by Agent send preflight.
- Feature: Agent send no longer performs fresh health detection when the selected Codex / Claude / OpenCode runtime has a recent healthy status.
- Feature: Runtime detection reports now read cached detection only. They no longer trigger slow command/version probing from read-only diagnostics.
- Feature: Startup project path refresh is delayed until after first render, and background disk sync interval changed from 1.2 seconds to 5 seconds.
- Product direction: Reduces cold-start and click latency while preserving manual health refresh and explicit runtime diagnostics.
- Safety boundary: This only changes local caching and UI scheduling. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`, `docs/VALIDATION_V7.1.7_HEALTH_PERFORMANCE.md`.
- Local verification: `node --check TaoAtom/app.js`, `node --check TaoAtom/assets/main.js`, and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.1.7"`, manifest `ExtensionBundleVersion="7.1.7"`, `LOCAL_DETECTION_CACHE_TTL_MS`, `MODEL_HEALTH_CACHE_TTL_MS`, `getFreshModelHealth`, `getLocalToolsDetection`, delayed `bridge.getProjectId`, and `STATE_SYNC_INTERVAL_MS`.
- Status: developed, pending AE runtime performance verification.

## 2026-06-08 10:45 - V7.1.8 bootstrap runtime load
- Feature: `assets/main.js` and `assets/settings.js` now render the visible UI first, then load `app.js` through `requestIdleCallback` or next-frame timeout.
- Feature: Added runtime loading state attributes: `data-runtime-state="loading|ready|error"` plus `__TAOATOM_APP_LOADING__` / `__TAOATOM_APP_READY__` guards to prevent duplicate runtime injection.
- Feature: Main panel health pill now starts as `未检测` / idle instead of `检测中`, so startup no longer implies an automatic health run.
- Feature: Fixed corrupted button title strings in `assets/main.js` that could break syntax in strict checks.
- Product direction: Reduces blank-panel feeling from the large `app.js` parse/execute cost while keeping the source file intact for the next staged modularization pass.
- Safety boundary: This changes load scheduling and UI state only. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `assets/main.js`, `assets/settings.js`, `assets/main.css`, `app.js`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`, `docs/VALIDATION_V7.1.8_BOOTSTRAP_LOAD.md`.
- Local verification: `node --check TaoAtom/app.js`, `node --check TaoAtom/assets/main.js`, `node --check TaoAtom/assets/settings.js`, and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.1.8"`, manifest `ExtensionBundleVersion="7.1.8"`, `scheduleAppScriptLoad`, `requestIdleCallback`, `data-runtime-state`, `__TAOATOM_APP_LOADING__`, `is-idle`, and `未检测`.
- Status: developed, pending AE startup performance verification.

## 2026-06-08 11:15 - V7.1.9 app split phase 1
- Feature: Extracted static built-in skills to `assets/runtime-default-skills.js`.
- Feature: Extracted AE edit recipes to `assets/runtime-agent-recipes.js`.
- Feature: Extracted Project Audit diagnostic tool specs to `assets/runtime-diagnostics-specs.js`.
- Feature: Extracted MCP tool schema list to `assets/runtime-mcp-tool-list.js`.
- Feature: `assets/main.js` and `assets/settings.js` now load these runtime modules before `app.js`.
- Product direction: Reduces main runtime parse cost and creates clear seams for future module extraction without changing the ordinary-user Agent surface.
- Size note: `app.js` changed from about `594,840` bytes / `11,854` lines before split work to about `555,945` bytes / `11,566` lines after this phase.
- Safety boundary: This is source organization and load order only. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `assets/main.js`, `assets/settings.js`, `assets/runtime-default-skills.js`, `assets/runtime-agent-recipes.js`, `assets/runtime-diagnostics-specs.js`, `assets/runtime-mcp-tool-list.js`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`, `docs/VALIDATION_V7.1.9_APP_SPLIT_PHASE1.md`.
- Local verification: `node --check TaoAtom/app.js`, `node --check TaoAtom/assets/main.js`, `node --check TaoAtom/assets/settings.js`, `node --check TaoAtom/assets/runtime-default-skills.js`, `node --check TaoAtom/assets/runtime-agent-recipes.js`, `node --check TaoAtom/assets/runtime-diagnostics-specs.js`, `node --check TaoAtom/assets/runtime-mcp-tool-list.js`, and `node --check TaoAtom/assets/custom-panel-host.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.1.9"`, manifest `ExtensionBundleVersion="7.1.9"`, and all runtime module hooks.
- Status: developed, pending AE startup and Agent runtime verification.

## 2026-06-08 11:50 - V7.2.0 state and health fix
- Feature: State persistence now strips preview frame `data:image` URLs / base64 payloads from session messages, revision snapshots, and message metadata before writing `app-state.json`.
- Feature: Long message and tool-result text is capped with a clear `[taoatom:state-truncated ...]` marker so the chat history remains readable without turning the state file into a binary archive.
- Feature: `revisionGraph` snapshots are normalized to lightweight messages and trimmed to 18 retained revisions, preventing repeated Agent/tool output from multiplying across snapshots.
- Feature: Model health checks now use per-model in-flight promises and per-model short cooldowns for Codex / Claude / OpenCode, so switching models no longer reuses another model's health run.
- Operational fix: The deployed CEP copy is synced to V7.2.0, and the oversized deployed `.state/app-state.json` is backed up before compaction.
- Product direction: Keeps the ordinary-user Agent surface responsive while preserving transcripts, preview image files, and prompt envelopes as separate evidence artifacts.
- Safety boundary: This changes local state hygiene and runtime health caching only. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`, `docs/VALIDATION_V7.2.0_STATE_HEALTH_FIX.md`.
- Local verification: `node --check TaoAtom/app.js` passed; static scan confirmed `TAOATOM_VERSION = "V7.2.0"`, manifest `ExtensionBundleVersion="7.2.0"`, state compaction helpers, and per-model health in-flight state.
- Status: developed, deployed to CEP for AE runtime verification.

## 2026-06-08 12:05 - V7.2.1 Codex config compatibility
- Fix: Codex Agent runs now use a per-session managed `CODEX_HOME` copied from the user's `.codex` directory.
- Fix: The managed config copy removes the incompatible `service_tier = "default"` line that makes Codex CLI `0.118.0` fail before running.
- Feature: Managed Codex home copies `auth.json`, `.codex-global-state.json`, `models_cache.json`, and `version.json`, so TaoAtom keeps using the user's current Codex login/context without mutating the global config file.
- Product direction: Health checks and real sends now align better: a healthy Codex CLI should not fail just because the panel inherited an older config field.
- Safety boundary: This is local runtime compatibility only. It does not add authorization, encryption, trial, payment, license, seat, or entitlement logic.
- Impacted modules: `app.js`, `CSXS/manifest.xml`, `01_Project_Plan.md`, `04_New_Features.md`, `docs/VALIDATION_V7.2.1_CODEX_CONFIG_COMPAT.md`.
- Local verification: `node --check TaoAtom/app.js` passed; sanitized config test confirmed active `service_tier="default"` is removed in the managed copy; `CODEX_HOME=<managed>` `codex --version` returned `codex-cli 0.118.0`.
- Status: developed, deployed to CEP for AE runtime verification.

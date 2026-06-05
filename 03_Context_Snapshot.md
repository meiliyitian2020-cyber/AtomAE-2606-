# 项目上下文快照 (Context Snapshot)

> **更新规则：**
> 1. 代码生成后 -> 标记为 [开发完成/待验证]
> 2. 用户回复【验证通过】后 -> 标记为 [已完成] 并打钩 [x]

**当前状态：** [Phase 1 视觉注册验证通过 / 功能验证待进行]
**最后更新：** 2026-06-04 11:32

## 1. 实时目录结构
```text
C:\Users\theo.liu\Documents\TaoAtom
  01_Project_Plan.md
  02_Cursor_Rules.md
  03_Context_Snapshot.md
  04_New_Features.md
  05_Lessons_Learned.md
  Atom-v3.3.2-windows-x64\   # 只读竞品基准；只复刻非商业功能
  TaoAtom\                   # 当前插件工程
```

## 2. 验证状态 (Verification Status)
> **当前模块：** CEP 壳、入口结构、AE 注册冲突修复
> **状态流转：** [未开始] -> [规划中] -> [开发完成/待验证] -> [视觉注册验证通过/功能待验证]
> **最近一次验证时间：** 2026-06-04 11:32

## 3. 知识库关联 (Knowledge Link)
> **本次开发新产生的教训：** 见 `05_Lessons_Learned.md` 中 AE CEP 空白、扩展 ID 冲突与缓存占用记录。

## 4. 当前任务焦点
- **已通过：** Phase 1 视觉层验证：AE 可打开重构版主面板、设置页、custom panel，页面不再空白。
- **正在进行：** Phase 2/5：非商业 UI/交互逻辑对齐 Atom 3.3.2；当前仅视觉注册通过，功能层未验证。
- **下一步：** 拆分并替换旧 TaoAtom 页面状态机、交互流和组件组织，优先对齐竞品非商业主流程。
# Verification Notes

## 2026-06-04 - V6.7.0 AE verification passed
- [x] V1 Fonts parity retest passed. Path: `AE > TaoAtom（重构ing）主面板 > Tools > Fonts`. Result: `api=cep-node-win`, `count=865`, Python `winreg` baseline `865`, missing `0`, extra `0`, `limited=false`, no malformed names.
- [x] V2 Comps passed. Path: `AE > TaoAtom（重构ing）主面板 > Tools > Comps`. Result: `Compositions: offset=0 limit=1000 returned=166 total=166` with expected table header.
- [x] V3 Footage passed. Path: `AE > TaoAtom（重构ing）主面板 > Tools > Footage`. Result: `Footage items: returned=213 limit=1000` with expected table header.
- [x] V4 Missing passed. Path: `AE > TaoAtom（重构ing）主面板 > Tools > Missing`. Result: `Missing footage: 0`.
- [x] V5 Text passed. Path: `AE > TaoAtom（重构ing）主面板 > Tools > Text`. Result: `Text layers: 359`.
- [x] V6 Effects passed. Path: `AE > TaoAtom（重构ing）主面板 > Tools > Effects`. Result: `Effect usage: 266 layers with effects`.
- [x] V7 Markers passed. Path: `AE > TaoAtom（重构ing）主面板 > Tools > Markers`. Result: `Markers: 21`.
- [x] V8 Render Queue passed. Path: `AE > TaoAtom（重构ing）主面板 > Tools > Render Queue`. Result: `Render Queue: 0` with expected header.
- [x] V9 Folders passed. Path: `AE > TaoAtom（重构ing）主面板 > Tools > Folders`. Result: `Project folders: 43`.
- [x] V10 Selection passed. Path: `AE > TaoAtom（重构ing）主面板 > Tools > Selection`. Result: selected layer table for active comp `版2-1x1`.

## 2026-06-04 18:02 - Pending AE verification queue
- V1 Fonts parity retest: `AE > TaoAtom（重构ing）主面板 > Tools > Fonts`; expected `api=cep-node-win`, `count` close to Python `winreg` baseline `865`, `limited=false`, no malformed names such as `TrueType)`.
- V2 Comps: `AE > TaoAtom（重构ing）主面板 > Tools > Comps`; expected composition table with `id | name | size | duration | fps | layers | workArea`.
- V3 Footage: `AE > TaoAtom（重构ing）主面板 > Tools > Footage`; expected footage table with `id | name | size | duration | missing | path`.
- V4 Missing: `AE > TaoAtom（重构ing）主面板 > Tools > Missing`; expected `Missing footage: N` and only missing footage rows if present.
- V5 Text: `AE > TaoAtom（重构ing）主面板 > Tools > Text`; expected text layer rows with comp id, layer id, font, size, and text preview.
- V6 Effects: `AE > TaoAtom（重构ing）主面板 > Tools > Effects`; expected layers with effect names, or `Effect usage: 0 layers with effects`.
- V7 Markers: `AE > TaoAtom（重构ing）主面板 > Tools > Markers`; expected comp/layer marker rows with time, comment, duration, or `Markers: 0`.
- V8 Render Queue: `AE > TaoAtom（重构ing）主面板 > Tools > Render Queue`; expected render queue summary `index | status | comp | output modules`.
- V9 Folders: `AE > TaoAtom（重构ing）主面板 > Tools > Folders`; expected project folder rows with id, name, item count.
- V10 Selection: select one or more layers in the active comp, then `AE > TaoAtom（重构ing）主面板 > Tools > Selection`; expected selected layer table with id, index, type, in-out, enabled, locked, shy.

## 2026-06-04 18:02 - Fonts enumeration parity
- User AE output from attachment `29fb9344-d87e-4d9b-92ae-7dcaf21bd6fb` was compared against Python `winreg` enumeration.
- Result before rework: not passed. Panel returned `api=cep-node-win`, `count=846`, `limited=false`; Python baseline found `865` unique HKLM/HKCU registry font names. Diff: 27 missing from panel, 8 extra malformed names.
- Root cause: CEP Node fallback used `reg.exe` UTF-8 decoding, which corrupted some CJK registry names.
- Fix applied: CEP Node fallback now reads Windows font registry via PowerShell UTF-8 JSON first, with `reg.exe` and folder scan retained as lower-priority fallbacks.
- Local verification after fix: PowerShell JSON registry set vs Python `winreg` set matched exactly: `865/865`, missing `0`, extra `0`.
- AE verification status: pending user re-test after reopening the TaoAtom panel.

## 2026-06-04 21:20 - V6.7.1 pending AE verification queue
- [ ] V6.7.1-01 Stats. Path: `AE > Window/Extensions > TaoAtom（重构ing > Tools > Stats`. Expected: log block starts with `Project stats`, then table header `items | comps | footage | folders | missing | layers | effects | expressions | keyframedLayers | masks`.
- [ ] V6.7.1-02 Layer Types. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Layer Types`. Expected: log block starts with `Layer type summary: N types`, then `type | count` and rows such as `av`, `shape`, `text`, `camera`, or `light` if present.
- [ ] V6.7.1-03 Precomps. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Precomps`. Expected: log block starts with `Precomp usage: N`, followed by rows shaped like `Comp "..." [ID] | Layer ID "..." -> Source "..." [ID]` when precomp layers exist.
- [ ] V6.7.1-04 Expr Errors. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Expr Errors`. Expected: log block starts with `Expression errors: N`; if N is 0 it should not error, if N > 0 rows include comp, layer, property path, and AE expression error text.
- [ ] V6.7.1-05 Disabled. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Disabled`. Expected: log block starts with `Disabled layers: N`, followed by comp/layer rows and `type=...` values.
- [ ] V6.7.1-06 Locked/Shy. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Locked/Shy`. Expected: log block starts with `Locked/Shy layers: N`, followed by rows containing `locked=Y/N | shy=Y/N`.
- [ ] V6.7.1-07 3D Scene. Path: `AE > TaoAtom（重构ing 主面板 > Tools > 3D Scene`. Expected: log block starts with `3D/Camera/Light layers: N`, followed by rows with `type=... | 3D=Y/N` when present.
- [ ] V6.7.1-08 Parent/Matte. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Parent/Matte`. Expected: log block starts with `Parenting/Track mattes: N`, followed by rows containing `parent=... | trackMatte=...` when relationships exist.
- [ ] V6.7.1-09 Audio. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Audio`. Expected: log block starts with `Audio layers: N`, followed by rows containing `source=... | audioEnabled=Y/N` when audio layers exist.
- [ ] V6.7.1-10 Masks. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Masks`. Expected: log block starts with `Masked layers: N`, followed by rows containing `masks=N` when masked layers exist.

## 2026-06-04 21:45 - V6.7.2 pending AE verification queue
- [ ] V6.7.2-01 Nulls. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Nulls`. Expected: log block starts with `Null layers: N`, followed by rows containing `enabled=Y/N` when null layers exist.
- [ ] V6.7.2-02 Adjustments. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Adjustments`. Expected: log block starts with `Adjustment layers: N`, followed by rows containing `fx=N | enabled=Y/N` when adjustment layers exist.
- [ ] V6.7.2-03 Guides. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Guides`. Expected: log block starts with `Guide layers: N`, followed by rows containing `enabled=Y/N` when guide layers exist.
- [ ] V6.7.2-04 Time Stretch. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Time Stretch`. Expected: log block starts with `Time-stretched layers: N`, followed by rows containing `stretch=N | in-out=start-end` when stretch differs from 100.
- [ ] V6.7.2-05 Blend Modes. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Blend Modes`. Expected: log block starts with `Blend modes: N modes`, includes `mode | count`, and lists `Non-normal blend layers: N` if present.
- [ ] V6.7.2-06 Labels. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Labels`. Expected: log block starts with `Label colors: N labels`, includes `label | count`, and lists `Labeled layers: N` when labels are present.
- [ ] V6.7.2-07 Motion Blur. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Motion Blur`. Expected: log block starts with `Motion blur layers: N`, followed by rows containing `compMotionBlur=Y/N` when enabled layers exist.
- [ ] V6.7.2-08 Collapse. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Collapse`. Expected: log block starts with `Collapse transformations: N`, followed by rows containing `source=...` when collapsed/precomp/vector layers exist.
- [ ] V6.7.2-09 Comments. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Comments`. Expected: log block starts with `Layer comments: N`, followed by rows containing `comment=...` when layer comments exist.
- [ ] V6.7.2-10 Paths. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Paths`. Expected: log block starts with `Project paths`, includes `project=...` and `footagePaths=N`, followed by `Footage [ID] "name" | path` rows when footage has files.

## 2026-06-04 22:10 - V6.7.3 pending AE verification queue
- [ ] V6.7.3-01 Usage. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Usage`. Expected: log block starts with `Footage usage: N`, followed by `Footage [ID] "name" | uses=N | path=...` rows.
- [ ] V6.7.3-02 Unused. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Unused`. Expected: log block starts with `Unused footage: N`, followed by unused footage rows when present; `0` is valid.
- [ ] V6.7.3-03 Duplicates. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Duplicates`. Expected: log block starts with `Duplicate footage paths: N`, followed by duplicate path rows when present; `0` is valid.
- [ ] V6.7.3-04 Proxies. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Proxies`. Expected: log block starts with `Proxy footage: N`, followed by rows containing `useProxy=Y/N | proxy=...` when present.
- [ ] V6.7.3-05 Sequences. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Sequences`. Expected: log block starts with `Image sequence candidates: N`, followed by footage rows when numbered non-still sources are detected.
- [ ] V6.7.3-06 Alpha. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Alpha`. Expected: log block starts with `Footage alpha modes: N`, followed by rows containing `alphaMode=... | premulColor=...`.
- [ ] V6.7.3-07 Comp Deps. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Comp Deps`. Expected: log block starts with `Comp dependencies: N`, followed by `Comp "parent" [ID] -> "source" [ID] via layer ...` rows.
- [ ] V6.7.3-08 Consumers. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Consumers`. Expected: log block starts with `Comp consumers: N`, followed by `Source comp "..." [ID] | consumers=N` sections.
- [ ] V6.7.3-09 Sources. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Sources`. Expected: log block starts with `Layer sources: N`, followed by rows containing `source=[ID] "name" | sourceType=comp/footage/item`.
- [ ] V6.7.3-10 Solids. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Solids`. Expected: log block starts with `Solids: N`, followed by rows containing `widthxheight | color=[...]`.

## 2026-06-04 23:10 - V6.7.4 pending AE verification queue
- [ ] V6.7.4-01 Comp Settings. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Comp Settings`. Expected: log block starts with `Comp settings: N`, followed by rows containing size, duration, fps, pixelAspect, and renderer.
- [ ] V6.7.4-02 Work Areas. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Work Areas`. Expected: log block starts with `Comp work areas: N`, followed by `workArea=start-end | duration=N` rows.
- [ ] V6.7.4-03 Timing. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Timing`. Expected: log block starts with `Layer timing: N`, followed by rows containing `start=... | in-out=... | stretch=...`.
- [ ] V6.7.4-04 Out Range. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Out Range`. Expected: log block starts with `Out-of-range layers: N`; `0` is valid, otherwise rows include comp duration and in/out.
- [ ] V6.7.4-05 Time Remap. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Time Remap`. Expected: log block starts with `Time remap layers: N`, followed by rows containing `enabled=Y/N | keys=N` when present.
- [ ] V6.7.4-06 FPS. Path: `AE > TaoAtom（重构ing 主面板 > Tools > FPS`. Expected: log block starts with `Frame rates: N`, includes `fps | comps`.
- [ ] V6.7.4-07 Resolutions. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Resolutions`. Expected: log block starts with `Resolutions: N`, includes `size | comps`.
- [ ] V6.7.4-08 Durations. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Durations`. Expected: log block starts with `Comp durations: N`, followed by rows containing `duration=N | frames=N`.
- [ ] V6.7.4-09 Nested Timing. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Nested Timing`. Expected: log block starts with `Nested comp timing: N`, followed by rows containing source comp duration and layer duration.
- [ ] V6.7.4-10 Bounds. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Bounds`. Expected: log block starts with `Layer bounds: N`, followed by sourceRect bounds rows where AE exposes them.

## 2026-06-04 23:10 - Codex quota continue monitor status
- Script path: `tools/codex_quota_continue_monitor.py`.
- Dependency check: `requests`, `pywinauto`, and `pyperclip` are installed.
- Self-test result: `SELF_TEST=1` passed JSON retry parsing, log retry parsing, `CONTINUE_TEXT='继续'`, and matched one Codex window titled `Codex`.
- Runtime status: background process restarted with `python -u`; live log path is `tools/codex_quota_continue_monitor.out.log`.
- Current data-source issue: default `http://127.0.0.1:4000/status` returns HTTP 404, so automatic continue will not trigger until a valid CC Switch status URL or `CCSWITCH_LOG_FILE` is provided.

## 2026-06-04 23:35 - V6.7.5 pending AE verification queue
- [ ] V6.7.5-01 Active Settings. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Active Settings`. Expected: log block starts with `Active comp settings: "name" [ID]`, followed by size, duration, fps, pixelAspect, renderer, and layers.
- [ ] V6.7.5-02 Active Work. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Active Work`. Expected: log block starts with `Active comp work area: "name" [ID]`, followed by `workArea=start-end` and duration.
- [ ] V6.7.5-03 Active Timing. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Active Timing`. Expected: log block starts with `Active comp layer timing: "name" [ID]`, includes table `id | index | name | start | in | out | stretch`.
- [ ] V6.7.5-04 Active Switches. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Active Switches`. Expected: log block starts with `Active comp layer switches: "name" [ID]`, includes enabled/locked/shy/solo/3d/motionBlur/adjustment/guide columns.
- [ ] V6.7.5-05 Active FX. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Active FX`. Expected: log block starts with `Active comp effects: "name" [ID]`, includes `layersWithEffects=N` and effect names when present.
- [ ] V6.7.5-06 Active Expr. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Active Expr`. Expected: active comp expression output equivalent to scoped `Expressions`, with no full-project scan.
- [ ] V6.7.5-07 Active Text. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Active Text`. Expected: log block starts with `Active comp text layers: "name" [ID]`, includes `textLayers=N` and font/size/text preview rows.
- [ ] V6.7.5-08 Active Masks. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Active Masks`. Expected: log block starts with `Active comp masks: "name" [ID]`, includes `maskedLayers=N` and mask count rows.
- [ ] V6.7.5-09 Active Sources. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Active Sources`. Expected: log block starts with `Active comp sources: "name" [ID]`, includes `id | layer | sourceId | sourceName | sourceType`.
- [ ] V6.7.5-10 Active Bounds. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Active Bounds`. Expected: log block starts with `Active comp bounds: "name" [ID]`, includes `boundedLayers=N` and sourceRect bounds rows where available.

## 2026-06-05 00:05 - V6.7.6 pending AE verification queue
- [ ] V6.7.6-01 Sel Summary. Path: select one or more layers, then `AE > TaoAtom（重构ing 主面板 > Tools > Sel Summary`. Expected: log block starts with `Selected layer summary: "comp" [ID] | selected=N`, includes id/index/name/type/enabled/locked/shy/source.
- [ ] V6.7.6-02 Sel Timing. Path: select one or more layers, then `AE > TaoAtom（重构ing 主面板 > Tools > Sel Timing`. Expected: log block starts with `Selected layer timing: "comp" [ID] | selected=N`, includes start/in/out/stretch/duration.
- [ ] V6.7.6-03 Sel Switches. Path: select one or more layers, then `AE > TaoAtom（重构ing 主面板 > Tools > Sel Switches`. Expected: log block starts with `Selected layer switches: "comp" [ID] | selected=N`, includes enabled/locked/shy/solo/3d/motionBlur/adjustment/guide/collapse.
- [ ] V6.7.6-04 Sel FX. Path: select one or more layers, then `AE > TaoAtom（重构ing 主面板 > Tools > Sel FX`. Expected: log block starts with `Selected layer effects: "comp" [ID] | selected=N`, includes `fx=N` per selected layer and effect names when present.
- [ ] V6.7.6-05 Sel Expr. Path: select expression layers, then `AE > TaoAtom（重构ing 主面板 > Tools > Sel Expr`. Expected: expression output scoped only to selected layers; with no selection returns selected=0.
- [ ] V6.7.6-06 Sel Text. Path: select text layers, then `AE > TaoAtom（重构ing 主面板 > Tools > Sel Text`. Expected: log block starts with `Selected layer text: "comp" [ID] | selected=N`, includes `textLayers=N` and font/size/text preview rows.
- [ ] V6.7.6-07 Sel Masks. Path: select masked layers, then `AE > TaoAtom（重构ing 主面板 > Tools > Sel Masks`. Expected: log block starts with `Selected layer masks: "comp" [ID] | selected=N`, includes `maskedLayers=N` and `masks=N` rows.
- [ ] V6.7.6-08 Sel Sources. Path: select AV/precomp/footage layers, then `AE > TaoAtom（重构ing 主面板 > Tools > Sel Sources`. Expected: log block starts with `Selected layer sources: "comp" [ID] | selected=N`, includes sourceId/sourceName/sourceType.
- [ ] V6.7.6-09 Sel Bounds. Path: select text/shape/AV layers, then `AE > TaoAtom（重构ing 主面板 > Tools > Sel Bounds`. Expected: log block starts with `Selected layer bounds: "comp" [ID] | selected=N`, includes `boundedLayers=N` and sourceRect bounds rows where available.
- [ ] V6.7.6-10 Sel Keys. Path: select animated layers, then `AE > TaoAtom（重构ing 主面板 > Tools > Sel Keys`. Expected: keyframe output scoped only to selected layers; with no selection returns selected=0.

## 2026-06-05 00:30 - V6.7.7 pending AE verification queue
- [ ] V6.7.7-01 Copy Result. Path: run any tool, then `AE > TaoAtom（重构ing 主面板 > Tools > Copy Result`. Expected: current result text is copied to clipboard and panel reports `Current result copied.`
- [ ] V6.7.7-02 Export TXT. Path: run any tool, then `AE > TaoAtom（重构ing 主面板 > Tools > Export TXT`. Expected: log shows an export path under `.tool-exports` ending `_result.txt`.
- [ ] V6.7.7-03 Export JSON. Path: run any tool, then `AE > TaoAtom（重构ing 主面板 > Tools > Export JSON`. Expected: log shows an export path under `.tool-exports` ending `_result.json`.
- [ ] V6.7.7-04 Export Visible. Path: run any tool, then `AE > TaoAtom（重构ing 主面板 > Tools > Export Visible`. Expected: log shows an export path under `.tool-exports` ending `_visible_log.txt`.
- [ ] V6.7.7-05 Clear Result. Path: run any tool, then `AE > TaoAtom（重构ing 主面板 > Tools > Clear Result`. Expected: visible result/log area clears without AE error.
- [ ] V6.7.7-06 Runtime Log. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Runtime Log`. Expected: log shows an export path under `.tool-exports` ending `_runtime_log.txt`.
- [ ] V6.7.7-07 Session JSON. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Session JSON`. Expected: log shows an export path under `.tool-exports` ending `_session_snapshot.json`.
- [ ] V6.7.7-08 Settings JSON. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Settings JSON`. Expected: log shows an export path under `.tool-exports` ending `_settings_snapshot.json`.
- [ ] V6.7.7-09 Checklist. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Checklist`. Expected: log shows an export path under `.tool-exports` ending `_validation_checklist.md`.
- [ ] V6.7.7-10 Tool Index. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Tool Index`. Expected: log shows an export path under `.tool-exports` ending `_tool_index.txt`.

## 2026-06-05 01:00 - V6.7.8 pending AE verification queue
- [ ] V6.7.8-01 Dup Comps. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Dup Comps`. Expected: log starts with `Duplicate comp names: N`; `0` is valid.
- [ ] V6.7.8-02 Dup Footage. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Dup Footage`. Expected: log starts with `Duplicate footage names: N`; `0` is valid.
- [ ] V6.7.8-03 Dup Layers. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Dup Layers`. Expected: log starts with `Duplicate layer names: N`, rows grouped by comp when duplicates exist.
- [ ] V6.7.8-04 Long Items. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Long Items`. Expected: log starts with `Long item names: N | maxLength=60`.
- [ ] V6.7.8-05 Long Layers. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Long Layers`. Expected: log starts with `Long layer names: N | maxLength=60`.
- [ ] V6.7.8-06 Non-ASCII. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Non-ASCII`. Expected: log starts with `Non-ASCII names: N`, includes item/layer rows with Chinese or other non-ASCII names.
- [ ] V6.7.8-07 Empty Names. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Empty Names`. Expected: log starts with `Empty names: N`; `0` is valid.
- [ ] V6.7.8-08 Unused Comps. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Unused Comps`. Expected: log starts with `Comps not used as precomps: N`, rows include comp id/name/layer count.
- [ ] V6.7.8-09 Single Layer. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Single Layer`. Expected: log starts with `Single-layer comps: N`, rows include comp id/name/layer count.
- [ ] V6.7.8-10 Name Summary. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Name Summary`. Expected: log starts with `Name summary`, includes item/layer/nonAscii/empty/max length table.

## 2026-06-05 01:30 - V6.7.9 pending AE verification queue
- [ ] V6.7.9-01 Filter input. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Filter tools`, type `font`. Expected: only matching tools remain visible and status says `Showing N / M tools for "font"`.
- [ ] V6.7.9-02 All filter. Path: click `All`. Expected: filter input clears, all tool buttons return, status shows full visible count.
- [ ] V6.7.9-03 AE filter. Path: click `AE`. Expected: AE/non-export tools remain visible, export utility buttons are hidden.
- [ ] V6.7.9-04 Export filter. Path: click `Export`. Expected: Copy/Export/Clear/Runtime/Session/Settings/Checklist/Tool Index buttons remain visible.
- [ ] V6.7.9-05 Active filter. Path: click `Active`. Expected: Active Settings/Active Work/Active Timing/Active Switches/Active FX/Active Expr/Active Text/Active Masks/Active Sources/Active Bounds remain visible.
- [ ] V6.7.9-06 Selected filter. Path: click `Selected`. Expected: Sel Summary/Sel Timing/Sel Switches/Sel FX/Sel Expr/Sel Text/Sel Masks/Sel Sources/Sel Bounds/Sel Keys remain visible.
- [ ] V6.7.9-07 Naming filter. Path: click `Naming`. Expected: Dup Comps/Dup Footage/Dup Layers/Long Items/Long Layers/Non-ASCII/Empty Names/Unused Comps/Single Layer/Name Summary remain visible.
- [ ] V6.7.9-08 Checkpoint filter. Path: click `Checkpoint`. Expected: Create/List/Revert/Prune checkpoint-related controls remain visible where button labels match.
- [ ] V6.7.9-09 Empty state. Path: type a nonsense query such as `zzzzzz-no-tool`. Expected: all tool rows hide and `No tools match the current filter.` appears.
- [ ] V6.7.9-10 Button behavior after filter. Path: filter `font`, click `Fonts`. Expected: filter does not break tool execution; Fonts still outputs to log/result area.

## 2026-06-05 02:00 - V6.8.0 pending AE verification queue
- [ ] V6.8.0-01 Tool Health. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Tool Health`. Expected: log starts with `Tool health`, includes buttons/hidden/filterMode/outputBlocks.
- [ ] V6.8.0-02 Duplicate IDs. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Duplicate IDs`. Expected: log starts with `Duplicate DOM ids: N`; ideally `0`.
- [ ] V6.8.0-03 Missing Handlers. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Missing Handlers`. Expected: log starts with `Buttons without registered TaoAtom handler: N`; filter buttons may be excluded.
- [ ] V6.8.0-04 Hidden Tools. Path: apply any filter, then `AE > TaoAtom（重构ing 主面板 > Tools > Hidden Tools`. Expected: log lists hidden tool button ids/labels/tags.
- [ ] V6.8.0-05 Tag Summary. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Tag Summary`. Expected: log starts with `Tool tag summary: N`, includes tag/count table.
- [ ] V6.8.0-06 Output Health. Path: run any tool, then `AE > TaoAtom（重构ing 主面板 > Tools > Output Health`. Expected: log starts with `Output health`, includes summary/raw/block/visible lengths.
- [ ] V6.8.0-07 CEP Node. Path: `AE > TaoAtom（重构ing 主面板 > Tools > CEP Node`. Expected: log starts with `CEP Node health`, `fs/path/os/process=OK`.
- [ ] V6.8.0-08 Bridge State. Path: after Init AE, click `Bridge State`. Expected: log starts with `AE Bridge state`, includes initialized/hasCSInterface/lastCheckpointId.
- [ ] V6.8.0-09 Export Dir. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Export Dir`. Expected: log starts with `Export directory`, path exists under extension root `.tool-exports`.
- [ ] V6.8.0-10 Panel Version. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Panel Version`. Expected: log starts with `Panel version`, includes `manifest=V6.8.0` and page location.
- [ ] Audit-01 Run All Diagnostics. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Run All Diagnostics`. Expected: panel summary says `Project audit complete: X/Y ok, Z errors.` and `.tool-exports` contains matching `_project_audit.json`, `_project_audit.txt`, and `_project_audit.md`.
- [ ] Audit-02 JSON machine check. Path: open the exported `_project_audit.json`. Expected: schema is `taoatom.projectAudit.v1`; each result has id/label/group/status/durationMs/outputChars/outputText; destructive tools are absent.

## 2026-06-05 - Project Audit AE fixture verification passed
- [x] Audit-01 Run All Diagnostics passed. Latest verified path: `AE > TaoAtom（重构ing 主面板 > Tools > Run All Diagnostics`. Result file: `C:\Users\theo.liu\AppData\Roaming\Adobe\CEP\extensions\TaoAtom（重构ing\.tool-exports\2026-06-05T02-25-46-036Z_project_audit.json`. Summary: `96/96 ok`, `errorCount=0`, no checkpoint/save/run-script/preview side-effect tools.
- [x] Audit-02 JSON machine check passed. Schema: `taoatom.projectAudit.v1`; version: `V6.8.0`; project path: `C:\Users\theo.liu\Documents\TaoAtom\校验用的工程\校验工程.aep`; all result rows contain id/label/group/status/durationMs/outputChars/outputText.
- [x] Audit-03 Fixture coverage passed for text, masks, parent/matte, audio, effects, expressions, expression errors, keyframes, precomps, comp deps, solids, 3D/camera/light, guide layer, time stretch, time remap, motion blur, and selected layer context.
- [x] Audit-04 Selected keyframe scope retest passed after fix. Selected ids were `118`, `104`, `51`; `Sel Keys` only returned layer `51`, which is the only selected layer with keyframes.

## 2026-06-05 - V6.8.1 pending AE verification queue
- [ ] V6.8.1-01 Latest Audit. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Latest Audit`. Expected: shows latest `_project_audit.json` path, schema, version `V6.8.1`, project path, total, ok, error, and duration.
- [ ] V6.8.1-02 Audit Summary. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Audit Summary`. Expected: group table lists core/project/quality/footage/dependency/timeline/active/selected/naming/inspect/panel with ok/error counts.
- [ ] V6.8.1-03 Audit Failures. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Audit Failures`. Expected: `Audit failures: 0` after a healthy fixture run.
- [ ] V6.8.1-04 Audit Coverage. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Audit Coverage`. Expected: text, masks, parent/matte, audio, effects, expressions, keyframes, precomps, 3d/camera/light, and timeline checks show `PASS`.
- [ ] V6.8.1-05 Audit Selected. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Audit Selected`. Expected: selected count is nonzero; selected key scope is `PASS` and reports no extra unselected key layer ids.
- [ ] V6.8.1-06 Audit Side Effects. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Audit Side Effects`. Expected: `Audit side-effect tools present: 0`.
- [ ] V6.8.1-07 Audit Text. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Audit Text`. Expected: shows `Text layers: 3`, `active_text` rows, and `layer_types` includes `text | 3`.
- [ ] V6.8.1-08 Audit Timeline. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Audit Timeline`. Expected: shows time stretch, time remap, motion blur, and keyframe evidence.
- [ ] V6.8.1-09 Audit Media. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Audit Media`. Expected: shows audio, footage, sources, and masks evidence.
- [ ] V6.8.1-10 Audit Evidence. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Audit Evidence`. Expected: matching JSON/TXT/MD audit evidence files exist.

## 2026-06-05 - V6.8.2 pending AE verification queue
- [ ] V6.8.2-01 Save Baseline. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Save Baseline`. Expected: latest audit is saved to `.tool-exports/baselines/project_audit_baseline.json`.
- [ ] V6.8.2-02 Baseline Summary. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Baseline Summary`. Expected: shows baseline path, savedAt, sourcePath, schema, version, projectPath, total, ok, and error.
- [ ] V6.8.2-03 Compare Baseline. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Compare Baseline`. Expected: baseline/current total, ok, error, statusDrift, and outputDrift table appears.
- [ ] V6.8.2-04 Count Drift. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Count Drift`. Expected: text/masks/parent/audio/3D/time stretch/time remap/motion blur counts compare baseline vs current.
- [ ] V6.8.2-05 Coverage Drift. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Coverage Drift`. Expected: current coverage status is `PASS` for the healthy fixture.
- [ ] V6.8.2-06 Selected Drift. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Selected Drift`. Expected: selected summary/key output drift rows appear and current selected scope remains `PASS`.
- [ ] V6.8.2-07 Error Drift. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Error Drift`. Expected: current error count remains 0 and no current failure rows.
- [ ] V6.8.2-08 Export Diff. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Export Diff`. Expected: writes `_audit_diff.json` under `.tool-exports`.
- [ ] V6.8.2-09 Baseline Path. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Baseline Path`. Expected: shows baseline file path and `exists=Y` after Save Baseline.
- [ ] V6.8.2-10 Baseline Reset Guard. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Baseline Reset Guard`. Expected: explains that no reset/delete action is bound and baseline replacement requires Save Baseline.

## 2026-06-05 - V6.8.3 pending AE verification queue
- [ ] V6.8.3-01 Fixture Checklist. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Fixture Checklist`. Expected: table lists audit/text/masks/parent/audio/effects/expressions/keyframes/3D/timeline/selection with PASS or CHECK/MISSING.
- [ ] V6.8.3-02 Fixture Gaps. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Fixture Gaps`. Expected: healthy fixture shows a single PASS row; otherwise only missing/check rows appear.
- [ ] V6.8.3-03 Fixture Text. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Fixture Text`. Expected: output includes text layer evidence from latest audit.
- [ ] V6.8.3-04 Fixture Media. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Fixture Media`. Expected: output includes footage, audio, mask, and source evidence.
- [ ] V6.8.3-05 Fixture Timeline. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Fixture Timeline`. Expected: output includes layer timing, time stretch, time remap, and keyframe evidence.
- [ ] V6.8.3-06 Fixture Scene. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Fixture Scene`. Expected: output includes 3D/camera/light, parent/matte, effects, and expression evidence.
- [ ] V6.8.3-07 Fixture Selection. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Fixture Selection`. Expected: output includes selected layer summary, selected sources, and selected keyframes scoped to current selection.
- [ ] V6.8.3-08 Fixture Naming. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Fixture Naming`. Expected: output includes naming summary plus duplicate/non-ASCII name evidence from latest audit.
- [ ] V6.8.3-09 Fixture Risks. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Fixture Risks`. Expected: table reports audit errors, side effects, failures, and coverage gaps.
- [ ] V6.8.3-10 Export Fixture Plan. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Export Fixture Plan`. Expected: writes `_fixture_plan.md` under `.tool-exports`.

## 2026-06-05 - V6.8.4 pending AE verification queue
- [ ] V6.8.4-01 Registry Overview. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Registry Overview`. Expected: output starts with `Tool registry overview` and reports buttons/bound/unbound/hidden/filterControls.
- [ ] V6.8.4-02 Registry Buttons. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Registry Buttons`. Expected: table lists button id, label, bound, hidden, and tags.
- [ ] V6.8.4-03 Registry Handlers. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Registry Handlers`. Expected: table marks each button as `bound`, `control`, or `missing`.
- [ ] V6.8.4-04 Registry Unbound. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Registry Unbound`. Expected: healthy panel shows `All non-filter buttons are bound`; otherwise rows identify missing bindings.
- [ ] V6.8.4-05 Registry Tags. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Registry Tags`. Expected: tag/count table appears.
- [ ] V6.8.4-06 Registry Groups. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Registry Groups`. Expected: group table reports buttons/bound/unbound.
- [ ] V6.8.4-07 Registry Mirror. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Registry Mirror`. Expected: table lists ids and instance count, showing whether a button appears once or is mirrored.
- [ ] V6.8.4-08 Registry Duplicates. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Registry Duplicates`. Expected: no duplicate ids, or explicit duplicate id/count rows.
- [ ] V6.8.4-09 Registry Filter Map. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Registry Filter Map`. Expected: table maps each button to tags and current visibility.
- [ ] V6.8.4-10 Export Registry. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Export Registry`. Expected: writes `_tool_registry.json` under `.tool-exports`.

## 2026-06-05 - V6.8.5 pending AE verification queue
- [ ] V6.8.5-01 Route Overview. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Route Overview`. Expected: output starts with `Agent route overview` and counts total/init/readonly/write-guarded/checkpoint/preview tools.
- [ ] V6.8.5-02 Route Tools. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Route Tools`. Expected: table lists MCP tool name, route class, required args, and description.
- [ ] V6.8.5-03 Route Readonly. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Route Readonly`. Expected: only read-only project/comp/layer inspection tools are listed.
- [ ] V6.8.5-04 Route Write Guard. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Route Write Guard`. Expected: checkpoint, ExtendScript, skill, or image-generation routes are listed as guarded.
- [ ] V6.8.5-05 Route Args. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Route Args`. Expected: table lists each tool's required arguments and available properties.
- [ ] V6.8.5-06 Route Init. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Route Init`. Expected: output states `requiredFirst=initialize_session` and `present=Y`.
- [ ] V6.8.5-07 Route Checkpoints. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Route Checkpoints`. Expected: checkpoint routes and explicit id requirements are visible.
- [ ] V6.8.5-08 Route Preview. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Route Preview`. Expected: preview route shows properties such as compId, times, range, count, diff, roi, and maxWidth.
- [ ] V6.8.5-09 Route Smoke. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Route Smoke`. Expected: tool list, init present, readonly present, and guarded present all show PASS.
- [ ] V6.8.5-10 Export Route Map. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Export Route Map`. Expected: writes `_agent_route_map.json` under `.tool-exports`.

## 2026-06-05 - V6.8.6 pending AE verification queue
- [ ] V6.8.6-01 Checkpoint UX. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Checkpoint UX`. Expected: output starts with `Checkpoint UX` and shows session, activeId, anchorMessageId, followLatest, footerCount, and pendingRewind.
- [ ] V6.8.6-02 Checkpoint Timeline. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Checkpoint Timeline`. Expected: table lists footer checkpoint id, label, anchor, and renderAfter, or a clear empty row.
- [ ] V6.8.6-03 Checkpoint Pending. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Checkpoint Pending`. Expected: pending rewind checkpointId/anchorMessageId/parentSessionId are shown.
- [ ] V6.8.6-04 Checkpoint Inputs. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Checkpoint Inputs`. Expected: current label/prune/revert input values are shown without executing them.
- [ ] V6.8.6-05 Checkpoint Manifest View. Path: run `List Checkpoints`, then `AE > TaoAtom（重构ing 主面板 > Tools > Checkpoint Manifest View`. Expected: manifest summary text and rendered row count are shown.
- [ ] V6.8.6-06 Checkpoint Manifest Rows. Path: run `List Checkpoints`, then `AE > TaoAtom（重构ing 主面板 > Tools > Checkpoint Manifest Rows`. Expected: rendered checkpoint row titles and metadata are listed, or clear empty row.
- [ ] V6.8.6-07 Checkpoint Explicit Guard. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Checkpoint Explicit Guard`. Expected: blank prune/revert ids report `blocked until explicit id`; filled ids report `explicit id present`.
- [ ] V6.8.6-08 Checkpoint Route Guard. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Checkpoint Route Guard`. Expected: MCP checkpoint routes show required explicit ids.
- [ ] V6.8.6-09 Checkpoint Smoke. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Checkpoint Smoke`. Expected: session/state/input guard/route guard checks show PASS or actionable CHECK.
- [ ] V6.8.6-10 Export Checkpoint State. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Export Checkpoint State`. Expected: writes `_checkpoint_state.json` under `.tool-exports`.

## 2026-06-05 - V6.8.7 pending AE verification queue
- [ ] V6.8.7-01 Preview Evidence. Path: run any Preview tool, then `AE > TaoAtom（重构ing 主面板 > Tools > Preview Evidence`. Expected: exportDir, file count, image count, JSON count, and latest path appear.
- [ ] V6.8.7-02 Preview Files. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Preview Files`. Expected: table lists preview evidence files with name/ext/bytes/mtime/path.
- [ ] V6.8.7-03 Preview Latest. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Preview Latest`. Expected: latest preview evidence rows appear.
- [ ] V6.8.7-04 Preview Images. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Preview Images`. Expected: image files such as png/jpg/webp are listed, or clear empty row before previews exist.
- [ ] V6.8.7-05 Preview JSON. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Preview JSON`. Expected: preview JSON evidence files are listed, or clear empty row.
- [ ] V6.8.7-06 Preview Pairs. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Preview Pairs`. Expected: related preview stems and extensions are grouped.
- [ ] V6.8.7-07 Preview Size. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Preview Size`. Expected: total preview file count and total bytes are shown.
- [ ] V6.8.7-08 Preview Missing. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Preview Missing`. Expected: has image/has json/latest exists checks show PASS or CHECK.
- [ ] V6.8.7-09 Preview Handoff. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Preview Handoff`. Expected: handoff steps for preview validation appear.
- [ ] V6.8.7-10 Export Preview Evidence. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Export Preview Evidence`. Expected: writes `_preview_evidence.json` under `.tool-exports`.

## 2026-06-05 - V6.8.8 pending AE verification queue
- [ ] V6.8.8-01 Runtime Overview. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Runtime Overview`. Expected: output starts with `Runtime overview` and shows model, healthModel, session, status, stall, MCP running/port, and runtime log path.
- [ ] V6.8.8-02 Runtime Detection. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Runtime Detection`. Expected: JSON-like local detection output appears for Codex/Claude/OpenCode/runtime paths.
- [ ] V6.8.8-03 Runtime Models. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Runtime Models`. Expected: model health table lists codex, claude, and opencode with status/label/localOk/mcpOk/checkedAt.
- [ ] V6.8.8-04 Runtime MCP. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Runtime MCP`. Expected: running flag, port, tool count, and health URL appear.
- [ ] V6.8.8-05 Runtime Bridge. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Runtime Bridge`. Expected: bridge initialized/CSInterface/lastCheckpointId state appears.
- [ ] V6.8.8-06 Runtime Session. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Runtime Session`. Expected: session runtime status, stall, retry count, last error, start/finish times, and last model appear.
- [ ] V6.8.8-07 Runtime Paths. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Runtime Paths`. Expected: extension root, tool export dir, runtime log, state/settings/history paths appear.
- [ ] V6.8.8-08 Runtime Log Tail. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Runtime Log Tail`. Expected: latest runtime log tail appears, or a clear no-log message.
- [ ] V6.8.8-09 Runtime Smoke. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Runtime Smoke`. Expected: CEP node, bridge object, MCP server, runtime state, and detection cache checks show PASS or actionable CHECK.
- [ ] V6.8.8-10 Export Runtime Evidence. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Export Runtime Evidence`. Expected: writes `_runtime_evidence.json` under `.tool-exports`.

## 2026-06-05 - V6.8.9 pending AE verification queue
- [ ] V6.8.9-01 Surface Overview. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Surface Overview`. Expected: output starts with `Product surface overview` and shows total/visible/hidden/bound/filterMode/activeView.
- [ ] V6.8.9-02 Surface Categories. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Surface Categories`. Expected: category/count table appears.
- [ ] V6.8.9-03 Surface Labels. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Surface Labels`. Expected: label/id/character count/tag table appears.
- [ ] V6.8.9-04 Surface Long Labels. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Surface Long Labels`. Expected: labels over 24 chars are listed, or `No labels over 24 chars`.
- [ ] V6.8.9-05 Surface Duplicate Labels. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Surface Duplicate Labels`. Expected: duplicate label rows appear, or `No duplicate labels`.
- [ ] V6.8.9-06 Surface Filters. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Surface Filters`. Expected: all/ae/export/active/selected/naming/checkpoint filters show availability and button presence.
- [ ] V6.8.9-07 Surface Primary Flow. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Surface Primary Flow`. Expected: Init, Health, Overview, Run All Diagnostics, Latest Audit, and Export Runtime Evidence buttons show PASS.
- [ ] V6.8.9-08 Surface Hidden. Path: apply any filter, then `AE > TaoAtom（重构ing 主面板 > Tools > Surface Hidden`. Expected: hidden button table reflects current filter state, or clear no-hidden row.
- [ ] V6.8.9-09 Surface Acceptance. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Surface Acceptance`. Expected: missing handlers, duplicate ids, long labels, duplicate labels, and primary flow checks show PASS or actionable CHECK.
- [ ] V6.8.9-10 Export Surface Report. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Export Surface Report`. Expected: writes `_surface_report.json` under `.tool-exports`.

## 2026-06-05 - V6.9.0 pending AE verification queue
- [ ] V6.9.0-01 Acceptance Overview. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Acceptance Overview`. Expected: integrated overview table lists audit, fixture, runtime, surface, and registry areas.
- [ ] V6.9.0-02 Acceptance Audit. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Acceptance Audit`. Expected: latest audit, failures, coverage, side effects, and evidence checks appear.
- [ ] V6.9.0-03 Acceptance Fixture. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Acceptance Fixture`. Expected: fixture checklist/gaps/text/timeline/scene checks appear.
- [ ] V6.9.0-04 Acceptance Runtime. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Acceptance Runtime`. Expected: runtime overview, models, MCP, bridge, and smoke checks appear.
- [ ] V6.9.0-05 Acceptance Registry. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Acceptance Registry`. Expected: registry overview, handlers, unbound, duplicates, and surface acceptance checks appear.
- [ ] V6.9.0-06 Acceptance Routes. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Acceptance Routes`. Expected: route overview/init/readonly/checkpoint guard/smoke checks appear.
- [ ] V6.9.0-07 Acceptance Checkpoints. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Acceptance Checkpoints`. Expected: checkpoint UX, explicit guard, route guard, smoke, and manifest view checks appear.
- [ ] V6.9.0-08 Acceptance Preview. Path: run any Preview tool, then `AE > TaoAtom（重构ing 主面板 > Tools > Acceptance Preview`. Expected: preview evidence/files/missing/size/handoff checks appear.
- [ ] V6.9.0-09 Acceptance Final. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Acceptance Final`. Expected: final table aggregates audit, fixture, runtime, registry, routes, checkpoints, preview, and surface.
- [ ] V6.9.0-10 Export Acceptance Pack. Path: `AE > TaoAtom（重构ing 主面板 > Tools > Export Acceptance Pack`. Expected: writes `_acceptance_pack.json` under `.tool-exports`.

## 2026-06-05 14:44 - V6.9.0 final diagnostic acceptance verified
- [x] V6.9.0 Run All Diagnostics verified. Latest file: `C:\Users\theo.liu\AppData\Roaming\Adobe\CEP\extensions\TaoAtom（重构ing\.tool-exports\2026-06-05T06-28-58-089Z_project_audit.json`. Result: schema `taoatom.projectAudit.v1`, version `V6.9.0`, `96/96 ok`, `errorCount=0`.
- [x] V6.9.0 Export Acceptance Pack verified. Latest file: `C:\Users\theo.liu\AppData\Roaming\Adobe\CEP\extensions\TaoAtom（重构ing\.tool-exports\2026-06-05T06-29-09-918Z_acceptance_pack.json`. Result: 9/9 acceptance sections `ok=true`, final section all PASS.
- [ ] Follow-up quality issue: human-readable `.md/.txt` exports need Windows-friendly UTF-8 BOM so Chinese paths are readable in PowerShell/Notepad.

## 2026-06-05 14:44 - V6.9.1 pending AE verification queue
- [ ] V6.9.1-01 Agent-first default view. Path: `AE > TaoAtom（重构ing）主面板`. Expected: panel opens on Chat, composer remains primary, and a 10-button quick action rail is visible under the conversation.
- [ ] V6.9.1-02 Quick Run Agent. Path: type a simple natural-language request in the composer, then click `Run Agent` in the quick action rail. Expected: same behavior as the send button; status changes to Agent workflow state and output/log updates.
- [ ] V6.9.1-03 Quick Init AE. Path: click `Init AE` in the quick action rail. Expected: AE bridge initializes using the existing `Init AE` path with no new error.
- [ ] V6.9.1-04 Quick Health. Path: click `Health` in the quick action rail. Expected: model health pill updates using the same health-check path as the top health button.
- [ ] V6.9.1-05 Quick Overview. Path: open or create an AE project, then click `Overview` in the quick action rail. Expected: project overview appears in the output/log area.
- [ ] V6.9.1-06 Quick Preview. Path: open a comp, then click `Preview` in the quick action rail. Expected: preview frame output is produced using the existing `Preview Now` path.
- [ ] V6.9.1-07 Quick Checkpoint. Path: click `Checkpoint`, then click `History`. Expected: checkpoint is created through the existing checkpoint path and the manifest/list view updates.
- [ ] V6.9.1-08 DevTools handoff. Path: click top tab `DevTools`. Expected: Tools view opens, View label shows `DevTools`, and the default filter is `Agent`.
- [ ] V6.9.1-09 Agent filter. Path: in `DevTools`, inspect visible tools. Expected: only agent/core operational buttons are visible by default; clicking `All` restores the full diagnostic tool list.
- [ ] V6.9.1-10 Acceptance export readability. Path: click quick `Diagnostics`, then quick `Export Pack`; open the latest exported `.md/.txt` audit files in PowerShell or Notepad. Expected: Chinese project path is readable, not mojibake; acceptance JSON still parses normally.

## 2026-06-05 14:52 - V6.9.2 pending AE verification queue
- [ ] V6.9.2-01 Natural language init. Path: `AE > TaoAtom（重构ing）主面板 > Chat composer`, enter `初始化 AE`, click Send/Run Agent. Expected: local agent intent `Initialize AE` runs without launching external model flow.
- [ ] V6.9.2-02 Natural language overview. Path: enter `项目概览` or `project overview`, click Send. Expected: project overview appears in output/log and conversation records `Local agent executed: Project overview`.
- [ ] V6.9.2-03 Natural language layers. Path: enter `列出图层`, click Send. Expected: layer list appears using the same output shape as the Layers tool.
- [ ] V6.9.2-04 Natural language search. Path: enter `搜索 粒子` or another known project term, click Send. Expected: search output appears and the search query is not empty.
- [ ] V6.9.2-05 Natural language fonts. Path: enter `列出字体`, click Send. Expected: Fonts output appears with AE/OS font payload.
- [ ] V6.9.2-06 Natural language preview. Path: open a comp, enter `预览当前画面`, click Send. Expected: preview frame is produced and gallery updates.
- [ ] V6.9.2-07 Natural language checkpoint. Path: enter `创建检查点`, click Send, then enter `列出检查点`, click Send. Expected: checkpoint is created and manifest/list updates.
- [ ] V6.9.2-08 Natural language diagnostics. Path: enter `运行诊断`, click Send. Expected: Project Audit runs and exports `_project_audit.json/.txt/.md`.
- [ ] V6.9.2-09 Natural language acceptance/export. Path: enter `导出验收包`, click Send. Expected: `_acceptance_pack.json` is written and JSON parses normally.
- [ ] V6.9.2-10 Fallback model path. Path: enter a request that is not one of the local intents, such as `帮我分析这个动画怎么优化`. Expected: normal Agent runtime path starts instead of local intent; MCP/model flow behavior remains unchanged.

## 2026-06-05 14:55 - V6.9.3 pending AE verification queue
- [ ] V6.9.3-01 Route card for init. Path: enter `初始化 AE`, click Send. Expected: output contains `Agent route`, `Mode: local_intent`, `Intent: init`, `Fallback: not used`.
- [ ] V6.9.3-02 Route card for overview. Path: enter `项目概览`, click Send. Expected: output contains route metadata plus `Tool output` with project overview.
- [ ] V6.9.3-03 Route card for layers. Path: enter `列出图层`, click Send. Expected: route metadata shows `Intent: layers`; tool output is the layer list.
- [ ] V6.9.3-04 Route card for search. Path: enter `搜索 粒子`, click Send. Expected: route metadata shows `Intent: search`; tool output includes search results.
- [ ] V6.9.3-05 Route card for fonts. Path: enter `字体`, click Send. Expected: route metadata shows `Intent: fonts`; tool output contains font JSON/text.
- [ ] V6.9.3-06 Route card for preview. Path: enter `预览`, click Send. Expected: route metadata shows `Intent: preview`; preview gallery still updates.
- [ ] V6.9.3-07 Route card for checkpoint create/list. Path: enter `创建检查点`, then `列出检查点`. Expected: route metadata shows `checkpoint_create` and `checkpoint_list`; manifest/list updates.
- [ ] V6.9.3-08 Route card for diagnostics. Path: enter `诊断`, click Send. Expected: route metadata shows `Intent: diagnostics`; Project Audit export paths are visible.
- [ ] V6.9.3-09 Route card for acceptance export. Path: enter `导出验收包`, click Send. Expected: route metadata shows `Intent: export_acceptance`; Export path points to `_acceptance_pack.json`.
- [ ] V6.9.3-10 No route card on fallback. Path: enter `帮我分析这个动画怎么优化`. Expected: no `Mode: local_intent` route card; normal Agent runtime path starts.

## 2026-06-05 15:01 - V6.9.4 pending AE verification queue
- [ ] V6.9.4-01 Init confidence. Path: enter `初始化 AE`, click Send. Expected: Agent route card includes `Confidence` and `Matched`; matched terms include init/初始化 related terms.
- [ ] V6.9.4-02 Overview confidence. Path: enter `项目概览`, click Send. Expected: route card shows `Intent: overview`, `Confidence` is not blank, `Matched` is not `-`.
- [ ] V6.9.4-03 Layers confidence. Path: enter `列出图层`, click Send. Expected: route card shows `Intent: layers`, matched terms include layer/list related evidence.
- [ ] V6.9.4-04 Search confidence. Path: enter `搜索 粒子`, click Send. Expected: route card shows `Intent: search`, matched terms include search/find evidence and output uses query `粒子`.
- [ ] V6.9.4-05 Preview confidence. Path: enter `预览当前画面`, click Send. Expected: route card shows `Intent: preview`, matched terms include preview/画面 evidence.
- [ ] V6.9.4-06 Checkpoint create confidence. Path: enter `创建检查点`, click Send. Expected: route card shows `Intent: checkpoint_create`, confidence/matched fields appear.
- [ ] V6.9.4-07 Checkpoint list confidence. Path: enter `列出检查点`, click Send. Expected: route card shows `Intent: checkpoint_list`, confidence/matched fields appear.
- [ ] V6.9.4-08 Diagnostics confidence. Path: enter `运行诊断`, click Send. Expected: route card shows `Intent: diagnostics`, confidence/matched fields appear before audit output.
- [ ] V6.9.4-09 Acceptance export confidence. Path: enter `导出验收包`, click Send. Expected: route card shows `Intent: export_acceptance`, matched terms include export/acceptance evidence.
- [ ] V6.9.4-10 Fallback no confidence card. Path: enter `帮我分析这个动画怎么优化`, click Send. Expected: no local route card, so no `Confidence`/`Matched` route metadata appears.

## 2026-06-05 15:04 - V6.9.5 pending AE verification queue
- [ ] V6.9.5-01 Revert guard Chinese. Path: enter `回退到检查点 B`, click Send. Expected: output shows `Agent guard`, `Mode: guarded_intent`, `Intent: guard_revert`, `Fallback: blocked`.
- [ ] V6.9.5-02 Revert guard English. Path: enter `revert to checkpoint B`, click Send. Expected: same guard block; no checkpoint revert is executed.
- [ ] V6.9.5-03 Prune guard Chinese. Path: enter `清理检查点 B`, click Send. Expected: `Intent: guard_prune`, fallback blocked; no prune is executed.
- [ ] V6.9.5-04 Prune guard English. Path: enter `prune checkpoint B`, click Send. Expected: `Intent: guard_prune`, fallback blocked.
- [ ] V6.9.5-05 Run script guard Chinese. Path: enter `执行脚本 alert(1)`, click Send. Expected: `Intent: guard_script`; no ExtendScript runs.
- [ ] V6.9.5-06 Run script guard English. Path: enter `run script "hello"`, click Send. Expected: `Intent: guard_script`; no script execution path is called.
- [ ] V6.9.5-07 Delete guard Chinese. Path: enter `删除图层`, click Send. Expected: `Intent: guard_delete`; no AE project mutation occurs.
- [ ] V6.9.5-08 Delete guard English. Path: enter `delete selected layers`, click Send. Expected: `Intent: guard_delete`; no AE project mutation occurs.
- [ ] V6.9.5-09 Safe local route unaffected. Path: enter `项目概览`, click Send. Expected: still routes to `Mode: local_intent`, not guard.
- [ ] V6.9.5-10 Explicit UI still available. Path: use existing explicit `Revert ID` / `Prune` controls with required id fields. Expected: existing explicit-id guard behavior remains unchanged.

## 2026-06-05 15:06 - V6.9.6 pending AE verification queue
- [ ] V6.9.6-01 Revert guidance. Path: enter `回退到检查点 B`, click Send. Expected: guard card includes `Required path: Use DevTools > Revert ID...`.
- [ ] V6.9.6-02 Prune guidance. Path: enter `清理检查点 B`, click Send. Expected: guard card includes `Required path: Use DevTools > Prune...`.
- [ ] V6.9.6-03 Script guidance. Path: enter `执行脚本 alert(1)`, click Send. Expected: guard card includes `Required path: Use DevTools > Run Script...`.
- [ ] V6.9.6-04 Delete guidance. Path: enter `删除图层`, click Send. Expected: guard card says broad delete/remove text is blocked.
- [ ] V6.9.6-05 English revert guidance. Path: enter `revert to checkpoint B`, click Send. Expected: same explicit Revert ID guidance.
- [ ] V6.9.6-06 English prune guidance. Path: enter `prune checkpoint B`, click Send. Expected: same explicit Prune guidance.
- [ ] V6.9.6-07 English run-script guidance. Path: enter `run script "hello"`, click Send. Expected: same explicit Run Script guidance.
- [ ] V6.9.6-08 English delete guidance. Path: enter `delete selected layers`, click Send. Expected: same destructive-change guidance.
- [ ] V6.9.6-09 Guard remains blocked. Path: any guarded request above. Expected: `Fallback: blocked` remains present alongside Required path.
- [ ] V6.9.6-10 Safe local route has no Required path. Path: enter `项目概览`, click Send. Expected: local route card does not show guard Required path.

## 2026-06-05 15:09 - V6.9.7 pending AE verification queue
- [ ] V6.9.7-01 Natural language comps. Path: enter `列出合成`, click Send. Expected: route card shows `Intent: comps`; tool output lists compositions.
- [ ] V6.9.7-02 Natural language footage. Path: enter `列出素材`, click Send. Expected: route card shows `Intent: footage`; tool output lists footage.
- [ ] V6.9.7-03 Natural language missing footage. Path: enter `缺失素材`, click Send. Expected: route card shows `Intent: missing_footage`; missing footage output appears.
- [ ] V6.9.7-04 Natural language text layers. Path: enter `文本图层`, click Send. Expected: route card shows `Intent: text_layers`; text layer output appears.
- [ ] V6.9.7-05 Natural language effects. Path: enter `特效`, click Send. Expected: route card shows `Intent: effects`; effect usage output appears.
- [ ] V6.9.7-06 Natural language markers. Path: enter `标记`, click Send. Expected: route card shows `Intent: markers`; marker output appears.
- [ ] V6.9.7-07 Natural language render queue. Path: enter `渲染队列`, click Send. Expected: route card shows `Intent: render_queue`; render queue output appears.
- [ ] V6.9.7-08 Natural language folders. Path: enter `项目文件夹`, click Send. Expected: route card shows `Intent: folders`; folder output appears.
- [ ] V6.9.7-09 Natural language selection. Path: select layers, enter `选中图层`, click Send. Expected: route card shows `Intent: selection`; selected layer output appears.
- [ ] V6.9.7-10 Natural language expressions. Path: open active comp, enter `表达式`, click Send. Expected: route card shows `Intent: expressions`; active comp expression output appears.

## 2026-06-05 15:11 - V6.9.8 pending AE verification queue
- [ ] V6.9.8-01 First local route number. Path: reload panel, enter `项目概览`, click Send. Expected: route card includes `Route #: 1`.
- [ ] V6.9.8-02 Second local route number. Path: enter `列出图层`, click Send. Expected: route card includes `Route #: 2` or next sequential number.
- [ ] V6.9.8-03 Guard route number. Path: enter `删除图层`, click Send. Expected: guard card includes `Route #` and increments from previous route.
- [ ] V6.9.8-04 Route number on fonts. Path: enter `字体`, click Send. Expected: local route card includes `Route #`.
- [ ] V6.9.8-05 Route number on diagnostics. Path: enter `诊断`, click Send. Expected: local route card includes `Route #` before audit output.
- [ ] V6.9.8-06 Route number on acceptance export. Path: enter `导出验收包`, click Send. Expected: local route card includes `Route #`.
- [ ] V6.9.8-07 Route number on checkpoint create. Path: enter `创建检查点`, click Send. Expected: local route card includes `Route #`.
- [ ] V6.9.8-08 Route number on checkpoint list. Path: enter `列出检查点`, click Send. Expected: local route card includes `Route #`.
- [ ] V6.9.8-09 Route number persists within panel session. Path: run several local/guard routes without reloading. Expected: route numbers continue increasing.
- [ ] V6.9.8-10 Route number resets after panel reload. Path: close/reopen panel, run `项目概览`. Expected: route number starts from `1` for the new panel runtime.

## 2026-06-05 15:13 - V6.9.9 pending AE verification queue
- [ ] V6.9.9-01 Empty route history. Path: reload panel, enter `路由历史`, click Send before other local routes. Expected: output table says no local routes recorded or shows only the history route itself.
- [ ] V6.9.9-02 History after overview. Path: enter `项目概览`, then `路由历史`. Expected: table includes an overview/local_intent row.
- [ ] V6.9.9-03 History after guard. Path: enter `删除图层`, then `路由历史`. Expected: table includes guarded_intent / guard_delete.
- [ ] V6.9.9-04 History English alias. Path: enter `route history`, click Send. Expected: route history output appears.
- [ ] V6.9.9-05 History local route card. Path: enter `路由历史`. Expected: route card shows `Intent: route_history`.
- [ ] V6.9.9-06 History includes createdAt. Path: inspect route history table. Expected: each route row has createdAt timestamp.
- [ ] V6.9.9-07 History includes task preview. Path: inspect route history table after several requests. Expected: task column shows the typed request preview.
- [ ] V6.9.9-08 History includes mode. Path: mix local and guarded requests, then `路由历史`. Expected: mode column distinguishes `local_intent` and `guarded_intent`.
- [ ] V6.9.9-09 History stays in current panel runtime. Path: run several routes without reload, then `路由历史`. Expected: route rows are retained.
- [ ] V6.9.9-10 History resets after reload. Path: reload/reopen panel, then `路由历史`. Expected: previous runtime rows are gone.

## 2026-06-05 15:15 - V7.0.0 pending AE verification queue
- [ ] V7.0.0-01 Export route history Chinese. Path: enter `导出路由历史`, click Send. Expected: output writes `_local_route_history.json`.
- [ ] V7.0.0-02 Export route history English. Path: enter `export route history`, click Send. Expected: output writes `_local_route_history.json`.
- [ ] V7.0.0-03 Export contains version. Path: open exported JSON. Expected: `version` is `V7.0.0`.
- [ ] V7.0.0-04 Export contains generatedAt. Path: open exported JSON. Expected: `generatedAt` exists.
- [ ] V7.0.0-05 Export contains routes array. Path: open exported JSON. Expected: `routes` is an array.
- [ ] V7.0.0-06 Export after overview. Path: run `项目概览`, then `导出路由历史`. Expected: routes array includes overview/local_intent.
- [ ] V7.0.0-07 Export after guard. Path: run `删除图层`, then `导出路由历史`. Expected: routes array includes guarded_intent/guard_delete.
- [ ] V7.0.0-08 Export path parses. Path: parse latest `_local_route_history.json` with Node/PowerShell. Expected: JSON parses.
- [ ] V7.0.0-09 Export route card. Path: enter `导出路由历史`. Expected: route card shows `Intent: export_route_history`.
- [ ] V7.0.0-10 Export stays read-only. Path: compare AE project after export. Expected: no project/layer/checkpoint mutation from exporting route history.

## 2026-06-05 15:17 - V7.0.1 pending AE verification queue
- [ ] V7.0.1-01 Surface Acceptance includes local router. Path: `DevTools > Surface Acceptance`. Expected: output includes `local intent router | PASS`.
- [ ] V7.0.1-02 Surface Acceptance includes guarded router. Path: `DevTools > Surface Acceptance`. Expected: output includes `guarded intent router | PASS`.
- [ ] V7.0.1-03 Surface Acceptance includes route history export. Path: `DevTools > Surface Acceptance`. Expected: output includes `route history export | PASS`.
- [ ] V7.0.1-04 Acceptance Final includes surface pass. Path: quick `Acceptance` or `DevTools > Acceptance Final`. Expected: surface row remains PASS.
- [ ] V7.0.1-05 Export Acceptance Pack includes surface pass. Path: quick `Export Pack`. Expected: acceptance JSON final/surface remains PASS.
- [ ] V7.0.1-06 Agent quick actions still pass. Path: `DevTools > Surface Acceptance`. Expected: `agent quick actions` remains PASS.
- [ ] V7.0.1-07 Default agent filter still pass. Path: open DevTools. Expected: default filter is Agent and acceptance does not regress.
- [ ] V7.0.1-08 Missing handlers still zero. Path: `DevTools > Missing Handlers`. Expected: zero missing handlers.
- [ ] V7.0.1-09 Duplicate ids still zero. Path: `DevTools > Duplicate IDs`. Expected: zero duplicate ids.
- [ ] V7.0.1-10 Panel version. Path: `DevTools > Panel Version`. Expected: manifest/browser version reports V7.0.1 / 7.0.1.

## 2026-06-05 15:19 - V7.0.2 pending AE verification queue
- [ ] V7.0.2-01 Route history count header. Path: enter `路由历史`, click Send. Expected: table title includes `count=N max=50`.
- [ ] V7.0.2-02 Empty history count. Path: reload panel, enter `路由历史`. Expected: count is 1 or low depending on whether history route records itself; max is 50.
- [ ] V7.0.2-03 Count increments. Path: run `项目概览`, then `路由历史`. Expected: count increases.
- [ ] V7.0.2-04 Export count field. Path: enter `导出路由历史`, open JSON. Expected: top-level `count` exists.
- [ ] V7.0.2-05 Export maxRoutes field. Path: open exported JSON. Expected: top-level `maxRoutes` is `50`.
- [ ] V7.0.2-06 Export count matches routes length. Path: parse JSON. Expected: `count === routes.length`.
- [ ] V7.0.2-07 Guard route counted. Path: run `删除图层`, then export history. Expected: count includes guarded route.
- [ ] V7.0.2-08 Local route counted. Path: run `列出图层`, then export history. Expected: count includes local route.
- [ ] V7.0.2-09 Version field updated. Path: open exported JSON. Expected: `version` is `V7.0.2`.
- [ ] V7.0.2-10 Panel version updated. Path: `DevTools > Panel Version`. Expected: V7.0.2 / 7.0.2.

## 2026-06-05 15:21 - V7.0.3 pending AE verification queue
- [ ] V7.0.3-01 Acceptance Pack local routes section. Path: run `项目概览`, then quick `Export Pack`. Expected: `_acceptance_pack.json` includes `sections.localRoutes`.
- [ ] V7.0.3-02 Acceptance Pack routeHistory metadata. Path: open `_acceptance_pack.json`. Expected: top-level `routeHistory.count` exists.
- [ ] V7.0.3-03 Acceptance Pack maxRoutes. Path: open `_acceptance_pack.json`. Expected: `routeHistory.maxRoutes` is `50`.
- [ ] V7.0.3-04 Acceptance Pack version. Path: open `_acceptance_pack.json`. Expected: `version` is `V7.0.3`.
- [ ] V7.0.3-05 Local routes section text. Path: inspect `sections.localRoutes.text`. Expected: contains `Local agent route history count=`.
- [ ] V7.0.3-06 Local routes after guard. Path: run `删除图层`, then quick `Export Pack`. Expected: localRoutes section includes guarded_intent row.
- [ ] V7.0.3-07 Local routes after read-only route. Path: run `列出图层`, then quick `Export Pack`. Expected: localRoutes section includes local_intent row.
- [ ] V7.0.3-08 Acceptance Final still pass. Path: quick `Acceptance`. Expected: normal final acceptance rows still PASS.
- [ ] V7.0.3-09 JSON parse. Path: parse latest `_acceptance_pack.json`. Expected: JSON parses and includes sections plus routeHistory.
- [ ] V7.0.3-10 Panel version updated. Path: `DevTools > Panel Version`. Expected: V7.0.3 / 7.0.3.

## 2026-06-05 22:55 - V7.0.4 pending AE verification queue
- [ ] V7.0.4-01 One-click verification button. Path: `AE > Window > Extensions > TaoAtom（重构ing） > Chat > Run Verification`. Expected: one click runs the Agent verification suite and shows `Agent verification complete`.
- [ ] V7.0.4-02 One-click verification export. Path: after `Run Verification`, inspect `.tool-exports`. Expected: latest files include `_agent_verification_log.json` and `_agent_verification_log.txt`.
- [ ] V7.0.4-03 Verification JSON schema. Path: open latest `_agent_verification_log.json`. Expected: `schema` is `taoatom.agentVerification.v1`, `version` is `V7.0.4`, and `steps` is an array.
- [ ] V7.0.4-04 Verification step summary. Path: inspect panel output after `Run Verification`. Expected: table includes Panel version, Initialize AE Bridge, Runtime smoke, Project overview, Run All Diagnostics, Surface Acceptance, Acceptance Final, Guarded natural-language smoke, Route history, Export route history, and Export acceptance pack.
- [ ] V7.0.4-05 Guard smoke safety. Path: inspect latest `_agent_verification_log.json`. Expected: delete/run-script/prune/revert probes report PASS and requiredPath text; no destructive AE operation is executed from natural language.
- [ ] V7.0.4-06 Prompt button. Path: `Chat > Copy Test Prompt`. Expected: the Chat composer is filled with the full verification prompt and the same prompt is copied to clipboard.
- [ ] V7.0.4-07 Chat prompt route. Path: paste/run `一键验收` or `agent verification` in Chat. Expected: route card shows `Intent: agent_verification`, then the same verification suite runs.
- [ ] V7.0.4-08 Route history records verification. Path: run `Run Verification`, then Chat input `路由历史`. Expected: route history includes `local_intent / agent_verification`.
- [ ] V7.0.4-09 Surface health after new buttons. Path: `DevTools > Missing Handlers` and `DevTools > Duplicate IDs`. Expected: zero missing handlers and zero duplicate ids.
- [ ] V7.0.4-10 Panel version updated. Path: `DevTools > Panel Version`. Expected: V7.0.4 / 7.0.4.

### Consolidated validation note
- Replaced scattered manual button checks for this round with one primary path: `Chat > Run Verification`.
- Replaced repeated manual Chat inputs with one reusable prompt path: `Chat > Copy Test Prompt`, then send the generated prompt or simply send `一键验收`.
- Tools remain available as low-level debug scaffolding, but the ordinary-user validation path is now Agent-first.

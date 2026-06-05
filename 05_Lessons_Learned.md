# 项目经验与避坑指南 (Lessons Learned)

> **核心作用：** 这是项目的“法律”和“历史”。Cursor 在写代码前**必须**阅读此文档。

## 1. 项目铁律 (Project Laws)
> **说明：** 由报错转化而来的永久性规范。一旦写入，等同于 Rule 文档。
(暂无)

## 2. 错题记录 (Error Log)
> **说明：** 记录具体的报错代码和修复方案，用于未来检索。

### 2026-06-04: AE CEP 实机打开 DevTools 空白，且首次点击不稳定
- **现象：** AE 菜单中 `TaoAtom DevTools` 第一次点击可能不弹窗，第二次弹出后内容区域为空，导致主面板、运行时健康度和检查点工具无法继续验证。
- **原因：** `dashboard.html`、`index.html`、`settings.html` 过度依赖入口 JS 动态生成全部 DOM；AE 内置 CEF 与普通浏览器能力不完全一致，一旦 `new URL`、`URLSearchParams`、`fetch` 或字体资源加载路径提前失败，页面会只剩空白宿主窗口。第二轮定位发现更关键的问题是 `TaoAtom-V6.6.6` 与重构目录同时使用 `com.taoatom.extension`，且额外注册了竞品没有的 `com.taoatom.extension.dashboard` 顶层扩展，导致 AE/CEP 仍可加载旧 ID 与旧缓存。
- **修复：** 为主面板、设置页、DevTools 增加静态 HTML/CSS 兜底骨架；入口 JS 改为兼容式路径解析与渐进增强；移除入口 CSS 的本地 `@font-face` 强依赖；custom panel slot 参数解析改为低版本 CEF 兼容实现。重构版改用独立 `com.taoatom.rebuild.extension` ID；manifest 对齐竞品注册流程，仅注册主面板、设置窗和 10 个 custom panel；DevTools 保留为资源页，由设置页打开，不再作为 AE 顶层菜单扩展；`.debug` 同步新 ID。
- **预防：** CEP 入口页不得只有空 `<body>` 加脚本；所有可打开窗口必须先有可见兜底内容，再由 JS 增强；涉及 AE 实机入口前，本地验证必须检查页面非空、控制台无 error、资源无失败请求。复制到 AE 目录前必须检查 Bundle/Extension ID 是否与已安装扩展冲突；manifest 变更后必须完全退出 AE/CEPHtmlEngine，否则旧缓存会继续占用并污染验证结果。


### 2026-06-04: Tool output visible sink, JSX smoke input, and checkpoint prune manifest
- Symptom: Settings Runtime tool buttons could execute but visible log area could keep showing stale session JSON; `"hello from taoatom";` failed as a harmless Run Script smoke test; checkpoint prune could refresh UI without a full manifest payload.
- Cause: Settings page kept generic `outputBox` inside a hidden debug sink; RunTelemetry only used raw `eval(code)` and did not retry simple expression input; `atom_pruneCheckpoints` returned removed/kept counts but not the updated manifest.
- Fix: Mirror `setOutput` into visible `projectContextBox`/`detectBox`; add a narrow expression fallback for single-line smoke inputs; require explicit checkpoint ids and return updated manifest from prune.
- Prevention: Every new tool button must have a visible output sink on each surface where it appears; checkpoint-destructive tools must reject empty id lists; manual smoke examples should include both expression input and statement input.
# Lessons Learned Addendum

## 2026-06-04: CEP Node Windows font registry encoding
- Symptom: Fonts button returned `api=cep-node-win`, but only 846 unique readable names versus 865 from Python `winreg`; CJK font names were missing, and malformed fragments such as `TrueType)` appeared.
- Cause: Reading Windows font registry through `reg.exe` and decoding as UTF-8 can corrupt localized registry value names in the CEP Node process.
- Fix: Use PowerShell to emit registry values as UTF-8 JSON as the primary CEP Node fallback; keep `reg.exe`, `System.Drawing`, and font-folder scans only as lower-priority fallbacks.
- Prevention: For Windows registry data containing localized names, compare against Python `winreg` and avoid treating `reg.exe` text output as authoritative.

## 2026-06-05: Project Audit fixture catches read-only tool false positives
- Symptom: One-click Project Audit returned 96/96 OK, but content inspection showed `Parent/Matte` listing every layer with `trackMatte=5012` and `Audio` listing many non-audio layers as audio-enabled.
- Cause: `TrackMatteType.NO_TRACK_MATTE` can stringify to numeric `5012` in AE, and `audioEnabled` can be true/available on layers that do not actually have audio.
- Fix: Treat `5012`/`TrackMatteType.NO_TRACK_MATTE` as no matte, and only list audio rows when `layer.hasAudio`, `layer.source.hasAudio`, or `layer.source.mainSource.hasAudio` is true.
- Prevention: Do not treat all Project Audit `status=ok` as semantic correctness. Inspect sentinel counts and false-positive-prone detectors after each fixture run.

## 2026-06-05: Selected keyframe diagnostics must honor layerIds
- Symptom: `Sel Keys` reported `selected=3` context elsewhere, but its keyframe output included unselected layers from the active composition.
- Cause: `atom_selectedLayerKeyframes` passed `layerIds`, but `atom_getKeyframes` only honored single `layerId` and fell back to scanning every layer.
- Fix: `atom_getKeyframes` now reads `opts.layerIds` and passes them into `__atom_getLayerTargets` when no single `layerId` is supplied.
- Prevention: For selected-scope tools, verify both the selected count and that every output layer id belongs to the selected set.

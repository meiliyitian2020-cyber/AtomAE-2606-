# TaoAtom V6.8.0 集中实机验证清单

生成时间：2026-06-05

代码节点：
- 分支：`codex/v6.8.0`
- 版本标签：`V6.8.0`
- 状态：V6.8.0 已完成并暂停继续开发，等待集中实机验证。

## 1. 本轮清单处理结论

### 已从必测清单移除

以下 V6.7.0 核心工具已由实机验证通过，不再放入本轮必测，只建议作为最终回归抽查：
- Fonts
- Comps
- Footage
- Missing
- Text
- Effects
- Markers
- Render Queue
- Folders
- Selection

历史已修复并通过视觉层验证的问题也不再作为本轮必测：
- TaoAtom DevTools 第一次点击无响应 / 空白页问题
- 主面板、设置页、custom panel slot 空白问题
- 字体 Windows 注册表对照差异问题
- checkpoint prune 空输入保护和显式 id 删除 / 回退保护问题

### 合并为同一验证场景的项目

以下项目可以在同一次 AE 工程打开状态下一起验证，但仍需要分别点击对应按钮，因为输出范围不同：
- 项目依赖类：`Precomps`、`Comp Deps`、`Consumers`、`Nested Timing`
- 全局时间类：`Comp Settings`、`Work Areas`、`Timing`、`Out Range`、`Time Remap`、`FPS`、`Resolutions`、`Durations`
- Active 范围类：`Active Settings`、`Active Work`、`Active Timing`、`Active Switches`、`Active FX`、`Active Expr`、`Active Text`、`Active Masks`、`Active Sources`、`Active Bounds`
- Selected 范围类：`Sel Summary`、`Sel Timing`、`Sel Switches`、`Sel FX`、`Sel Expr`、`Sel Text`、`Sel Masks`、`Sel Sources`、`Sel Bounds`、`Sel Keys`
- 命名卫生类：`Dup Comps`、`Dup Footage`、`Dup Layers`、`Long Items`、`Long Layers`、`Non-ASCII`、`Empty Names`、`Unused Comps`、`Single Layer`、`Name Summary`
- 面板自检类：`Tool Health`、`Duplicate IDs`、`Missing Handlers`、`Hidden Tools`、`Tag Summary`、`Output Health`、`CEP Node`、`Bridge State`、`Export Dir`、`Panel Version`

注意：V6.8.0 的自检能覆盖“按钮是否存在 / 是否绑 handler / 过滤是否隐藏”的面板健康度，但不能替代每个 AE 工具的真实输出验证。

### 本轮必测总数

本轮必测共 100 项：
- V6.7.1：10 项
- V6.7.2：10 项
- V6.7.3：10 项
- V6.7.4：10 项
- V6.7.5：10 项
- V6.7.6：10 项
- V6.7.7：10 项
- V6.7.8：10 项
- V6.7.9：10 项
- V6.8.0：10 项

## 2. 建议验证顺序

1. 先打开 AE 工程，确认 `AE > Window > Extensions > TaoAtom（重构ing` 主面板可打开且 Tools 页有内容。
2. 先测 V6.7.9 过滤和 V6.8.0 自检，确认面板按钮、标签、handler、输出区健康。
3. 再测 V6.7.7 导出工具，确认后续日志能导出留证。
4. 再测 V6.7.1 到 V6.7.4 的全局项目诊断。
5. 再测 V6.7.5 的 Active Comp 工具。
6. 最后选中一组有代表性的图层，测 V6.7.6 的 Selected 工具。

## 3. V6.7.9 面板过滤与导航

- [ ] V6.7.9-01 Filter input。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Filter tools`，输入 `font`。预期：只显示匹配工具，状态显示 `Showing N / M tools for "font"`。
- [ ] V6.7.9-02 All filter。路径：点击 `All`。预期：输入框清空，所有工具按钮恢复，状态显示完整数量。
- [ ] V6.7.9-03 AE filter。路径：点击 `AE`。预期：AE / 非导出工具可见，导出类按钮隐藏。
- [ ] V6.7.9-04 Export filter。路径：点击 `Export`。预期：Copy / Export / Clear / Runtime / Session / Settings / Checklist / Tool Index 等导出工具可见。
- [ ] V6.7.9-05 Active filter。路径：点击 `Active`。预期：Active Settings / Active Work / Active Timing / Active Switches / Active FX / Active Expr / Active Text / Active Masks / Active Sources / Active Bounds 可见。
- [ ] V6.7.9-06 Selected filter。路径：点击 `Selected`。预期：Sel Summary / Sel Timing / Sel Switches / Sel FX / Sel Expr / Sel Text / Sel Masks / Sel Sources / Sel Bounds / Sel Keys 可见。
- [ ] V6.7.9-07 Naming filter。路径：点击 `Naming`。预期：Dup Comps / Dup Footage / Dup Layers / Long Items / Long Layers / Non-ASCII / Empty Names / Unused Comps / Single Layer / Name Summary 可见。
- [ ] V6.7.9-08 Checkpoint filter。路径：点击 `Checkpoint`。预期：Create / List / Revert / Prune 等 checkpoint 控制可见。
- [ ] V6.7.9-09 Empty state。路径：Filter tools 输入 `zzzzzz-no-tool`。预期：所有工具行隐藏，出现 `No tools match the current filter.`。
- [ ] V6.7.9-10 Button behavior after filter。路径：Filter tools 输入 `font` 后点击 `Fonts`。预期：过滤不影响工具执行，Fonts 仍输出到 log/result 区。

## 4. V6.8.0 面板与工具健康自检

- [ ] V6.8.0-01 Tool Health。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Tool Health`。预期：输出以 `Tool health` 开头，包含 buttons / hidden / filterMode / outputBlocks。
- [ ] V6.8.0-02 Duplicate IDs。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Duplicate IDs`。预期：输出以 `Duplicate DOM ids: N` 开头，理想值为 `0`。
- [ ] V6.8.0-03 Missing Handlers。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Missing Handlers`。预期：输出以 `Buttons without registered TaoAtom handler: N` 开头，过滤按钮可被排除。
- [ ] V6.8.0-04 Hidden Tools。路径：先任意应用一个 filter，再点击 `Hidden Tools`。预期：输出隐藏工具 button id / label / tags。
- [ ] V6.8.0-05 Tag Summary。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Tag Summary`。预期：输出以 `Tool tag summary: N` 开头，包含 tag/count 表。
- [ ] V6.8.0-06 Output Health。路径：先运行任意工具，再点击 `Output Health`。预期：输出以 `Output health` 开头，包含 summary/raw/block/visible lengths。
- [ ] V6.8.0-07 CEP Node。路径：`AE > TaoAtom（重构ing 主面板 > Tools > CEP Node`。预期：输出以 `CEP Node health` 开头，`fs/path/os/process=OK`。
- [ ] V6.8.0-08 Bridge State。路径：点击 `Init AE` 后点击 `Bridge State`。预期：输出以 `AE Bridge state` 开头，包含 initialized / hasCSInterface / lastCheckpointId。
- [ ] V6.8.0-09 Export Dir。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Export Dir`。预期：输出以 `Export directory` 开头，路径存在于扩展目录 `.tool-exports` 下。
- [ ] V6.8.0-10 Panel Version。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Panel Version`。预期：输出以 `Panel version` 开头，包含 `manifest=V6.8.0` 和 page location。

## 5. V6.7.7 输出导出工具

先运行任意一个 AE 工具，让 result/log 区有内容。

- [ ] V6.7.7-01 Copy Result。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Copy Result`。预期：当前 result 文本复制到剪贴板，面板显示 `Current result copied.`
- [ ] V6.7.7-02 Export TXT。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Export TXT`。预期：输出 `.tool-exports` 下 `_result.txt` 文件路径。
- [ ] V6.7.7-03 Export JSON。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Export JSON`。预期：输出 `.tool-exports` 下 `_result.json` 文件路径。
- [ ] V6.7.7-04 Export Visible。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Export Visible`。预期：输出 `.tool-exports` 下 `_visible_log.txt` 文件路径。
- [ ] V6.7.7-05 Clear Result。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Clear Result`。预期：可见 result/log 区清空，无 AE 报错。
- [ ] V6.7.7-06 Runtime Log。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Runtime Log`。预期：输出 `.tool-exports` 下 `_runtime_log.txt` 文件路径。
- [ ] V6.7.7-07 Session JSON。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Session JSON`。预期：输出 `.tool-exports` 下 `_session_snapshot.json` 文件路径。
- [ ] V6.7.7-08 Settings JSON。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Settings JSON`。预期：输出 `.tool-exports` 下 `_settings_snapshot.json` 文件路径。
- [ ] V6.7.7-09 Checklist。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Checklist`。预期：输出 `.tool-exports` 下 `_validation_checklist.md` 文件路径。
- [ ] V6.7.7-10 Tool Index。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Tool Index`。预期：输出 `.tool-exports` 下 `_tool_index.txt` 文件路径。

## 6. V6.7.1 扩展只读诊断

- [ ] V6.7.1-01 Stats。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Stats`。预期：输出以 `Project stats` 开头，包含 items / comps / footage / folders / missing / layers / effects / expressions / keyframedLayers / masks。
- [ ] V6.7.1-02 Layer Types。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Layer Types`。预期：输出以 `Layer type summary: N types` 开头，包含 `type | count`。
- [ ] V6.7.1-03 Precomps。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Precomps`。预期：输出以 `Precomp usage: N` 开头，有预合成时列出 Comp / Layer / Source。
- [ ] V6.7.1-04 Expr Errors。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Expr Errors`。预期：输出以 `Expression errors: N` 开头，`0` 合法；大于 0 时包含 comp / layer / property path / AE error。
- [ ] V6.7.1-05 Disabled。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Disabled`。预期：输出以 `Disabled layers: N` 开头，包含 comp/layer/type。
- [ ] V6.7.1-06 Locked/Shy。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Locked/Shy`。预期：输出以 `Locked/Shy layers: N` 开头，包含 `locked=Y/N | shy=Y/N`。
- [ ] V6.7.1-07 3D Scene。路径：`AE > TaoAtom（重构ing 主面板 > Tools > 3D Scene`。预期：输出以 `3D/Camera/Light layers: N` 开头，包含 `type=... | 3D=Y/N`。
- [ ] V6.7.1-08 Parent/Matte。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Parent/Matte`。预期：输出以 `Parenting/Track mattes: N` 开头，包含 parent / trackMatte。
- [ ] V6.7.1-09 Audio。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Audio`。预期：输出以 `Audio layers: N` 开头，有音频时包含 source / audioEnabled。
- [ ] V6.7.1-10 Masks。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Masks`。预期：输出以 `Masked layers: N` 开头，有遮罩时包含 `masks=N`。

## 7. V6.7.2 项目质量只读诊断

- [ ] V6.7.2-01 Nulls。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Nulls`。预期：输出以 `Null layers: N` 开头，有空对象时包含 enabled。
- [ ] V6.7.2-02 Adjustments。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Adjustments`。预期：输出以 `Adjustment layers: N` 开头，包含 fx/enabled。
- [ ] V6.7.2-03 Guides。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Guides`。预期：输出以 `Guide layers: N` 开头，包含 enabled。
- [ ] V6.7.2-04 Time Stretch。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Time Stretch`。预期：输出以 `Time-stretched layers: N` 开头，包含 stretch / in-out。
- [ ] V6.7.2-05 Blend Modes。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Blend Modes`。预期：输出以 `Blend modes: N modes` 开头，包含 `mode | count`。
- [ ] V6.7.2-06 Labels。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Labels`。预期：输出以 `Label colors: N labels` 开头，包含 `label | count`。
- [ ] V6.7.2-07 Motion Blur。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Motion Blur`。预期：输出以 `Motion blur layers: N` 开头，包含 compMotionBlur。
- [ ] V6.7.2-08 Collapse。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Collapse`。预期：输出以 `Collapse transformations: N` 开头，有折叠/连续栅格化时包含 source。
- [ ] V6.7.2-09 Comments。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Comments`。预期：输出以 `Layer comments: N` 开头，有注释时包含 comment。
- [ ] V6.7.2-10 Paths。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Paths`。预期：输出以 `Project paths` 开头，包含 project 和 footagePaths。

## 8. V6.7.3 素材依赖只读诊断

- [ ] V6.7.3-01 Usage。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Usage`。预期：输出以 `Footage usage: N` 开头，包含 footage id/name/uses/path。
- [ ] V6.7.3-02 Unused。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Unused`。预期：输出以 `Unused footage: N` 开头，`0` 合法。
- [ ] V6.7.3-03 Duplicates。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Duplicates`。预期：输出以 `Duplicate footage paths: N` 开头，`0` 合法。
- [ ] V6.7.3-04 Proxies。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Proxies`。预期：输出以 `Proxy footage: N` 开头，有代理时包含 useProxy/proxy。
- [ ] V6.7.3-05 Sequences。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Sequences`。预期：输出以 `Image sequence candidates: N` 开头。
- [ ] V6.7.3-06 Alpha。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Alpha`。预期：输出以 `Footage alpha modes: N` 开头，包含 alphaMode / premulColor。
- [ ] V6.7.3-07 Comp Deps。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Comp Deps`。预期：输出以 `Comp dependencies: N` 开头，包含 parent comp -> source comp。
- [ ] V6.7.3-08 Consumers。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Consumers`。预期：输出以 `Comp consumers: N` 开头，包含 source comp consumers。
- [ ] V6.7.3-09 Sources。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Sources`。预期：输出以 `Layer sources: N` 开头，包含 sourceId/sourceName/sourceType。
- [ ] V6.7.3-10 Solids。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Solids`。预期：输出以 `Solids: N` 开头，包含 widthxheight / color。

## 9. V6.7.4 时间线与合成只读诊断

- [ ] V6.7.4-01 Comp Settings。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Comp Settings`。预期：输出以 `Comp settings: N` 开头，包含 size / duration / fps / pixelAspect / renderer。
- [ ] V6.7.4-02 Work Areas。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Work Areas`。预期：输出以 `Comp work areas: N` 开头，包含 workArea / duration。
- [ ] V6.7.4-03 Timing。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Timing`。预期：输出以 `Layer timing: N` 开头，包含 start / in-out / stretch。
- [ ] V6.7.4-04 Out Range。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Out Range`。预期：输出以 `Out-of-range layers: N` 开头，`0` 合法。
- [ ] V6.7.4-05 Time Remap。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Time Remap`。预期：输出以 `Time remap layers: N` 开头，有时间重映射时包含 enabled/keys。
- [ ] V6.7.4-06 FPS。路径：`AE > TaoAtom（重构ing 主面板 > Tools > FPS`。预期：输出以 `Frame rates: N` 开头，包含 `fps | comps`。
- [ ] V6.7.4-07 Resolutions。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Resolutions`。预期：输出以 `Resolutions: N` 开头，包含 `size | comps`。
- [ ] V6.7.4-08 Durations。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Durations`。预期：输出以 `Comp durations: N` 开头，包含 duration / frames。
- [ ] V6.7.4-09 Nested Timing。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Nested Timing`。预期：输出以 `Nested comp timing: N` 开头，包含 source comp duration 和 layer duration。
- [ ] V6.7.4-10 Bounds。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Bounds`。预期：输出以 `Layer bounds: N` 开头，AE 可暴露 bounds 的图层有 sourceRect 行。

## 10. V6.7.5 Active Comp 范围诊断

先打开一个 active composition。

- [ ] V6.7.5-01 Active Settings。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Active Settings`。预期：输出以 `Active comp settings: "name" [ID]` 开头，包含 size / duration / fps / pixelAspect / renderer / layers。
- [ ] V6.7.5-02 Active Work。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Active Work`。预期：输出以 `Active comp work area: "name" [ID]` 开头，包含 workArea/duration。
- [ ] V6.7.5-03 Active Timing。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Active Timing`。预期：输出以 `Active comp layer timing: "name" [ID]` 开头，包含 id/index/name/start/in/out/stretch。
- [ ] V6.7.5-04 Active Switches。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Active Switches`。预期：输出以 `Active comp layer switches: "name" [ID]` 开头，包含 enabled/locked/shy/solo/3d/motionBlur/adjustment/guide。
- [ ] V6.7.5-05 Active FX。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Active FX`。预期：输出以 `Active comp effects: "name" [ID]` 开头，包含 layersWithEffects 和效果名。
- [ ] V6.7.5-06 Active Expr。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Active Expr`。预期：只输出 active comp 范围内的表达式结果，不扫全项目。
- [ ] V6.7.5-07 Active Text。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Active Text`。预期：输出以 `Active comp text layers: "name" [ID]` 开头，包含 textLayers/font/size/text preview。
- [ ] V6.7.5-08 Active Masks。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Active Masks`。预期：输出以 `Active comp masks: "name" [ID]` 开头，包含 maskedLayers/mask count。
- [ ] V6.7.5-09 Active Sources。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Active Sources`。预期：输出以 `Active comp sources: "name" [ID]` 开头，包含 id/layer/sourceId/sourceName/sourceType。
- [ ] V6.7.5-10 Active Bounds。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Active Bounds`。预期：输出以 `Active comp bounds: "name" [ID]` 开头，包含 boundedLayers/sourceRect。

## 11. V6.7.6 Selected Layer 范围诊断

先在 active composition 中选中一组有代表性的图层，最好包含 AV/precomp、shape/text、带效果、带表达式、带 keyframe、带 mask 的图层。

- [ ] V6.7.6-01 Sel Summary。路径：选中图层后 `AE > TaoAtom（重构ing 主面板 > Tools > Sel Summary`。预期：输出以 `Selected layer summary: "comp" [ID] | selected=N` 开头，包含 id/index/name/type/enabled/locked/shy/source。
- [ ] V6.7.6-02 Sel Timing。路径：选中图层后 `AE > TaoAtom（重构ing 主面板 > Tools > Sel Timing`。预期：输出以 `Selected layer timing: "comp" [ID] | selected=N` 开头，包含 start/in/out/stretch/duration。
- [ ] V6.7.6-03 Sel Switches。路径：选中图层后 `AE > TaoAtom（重构ing 主面板 > Tools > Sel Switches`。预期：输出以 `Selected layer switches: "comp" [ID] | selected=N` 开头，包含 enabled/locked/shy/solo/3d/motionBlur/adjustment/guide/collapse。
- [ ] V6.7.6-04 Sel FX。路径：选中图层后 `AE > TaoAtom（重构ing 主面板 > Tools > Sel FX`。预期：输出以 `Selected layer effects: "comp" [ID] | selected=N` 开头，包含 fx count 和效果名。
- [ ] V6.7.6-05 Sel Expr。路径：选中表达式图层后 `AE > TaoAtom（重构ing 主面板 > Tools > Sel Expr`。预期：只输出选中图层的表达式；无选择时 selected=0。
- [ ] V6.7.6-06 Sel Text。路径：选中文字图层后 `AE > TaoAtom（重构ing 主面板 > Tools > Sel Text`。预期：输出以 `Selected layer text: "comp" [ID] | selected=N` 开头，包含 textLayers/font/size/text preview。
- [ ] V6.7.6-07 Sel Masks。路径：选中带 mask 图层后 `AE > TaoAtom（重构ing 主面板 > Tools > Sel Masks`。预期：输出以 `Selected layer masks: "comp" [ID] | selected=N` 开头，包含 maskedLayers 和 masks=N。
- [ ] V6.7.6-08 Sel Sources。路径：选中 AV/precomp/footage 图层后 `AE > TaoAtom（重构ing 主面板 > Tools > Sel Sources`。预期：输出以 `Selected layer sources: "comp" [ID] | selected=N` 开头，包含 sourceId/sourceName/sourceType。
- [ ] V6.7.6-09 Sel Bounds。路径：选中文字/形状/AV 图层后 `AE > TaoAtom（重构ing 主面板 > Tools > Sel Bounds`。预期：输出以 `Selected layer bounds: "comp" [ID] | selected=N` 开头，包含 boundedLayers/sourceRect。
- [ ] V6.7.6-10 Sel Keys。路径：选中有关键帧图层后 `AE > TaoAtom（重构ing 主面板 > Tools > Sel Keys`。预期：只输出选中图层的 keyframe 信息；无选择时 selected=0。

## 12. V6.7.8 命名卫生诊断

- [ ] V6.7.8-01 Dup Comps。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Dup Comps`。预期：输出以 `Duplicate comp names: N` 开头，`0` 合法。
- [ ] V6.7.8-02 Dup Footage。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Dup Footage`。预期：输出以 `Duplicate footage names: N` 开头，`0` 合法。
- [ ] V6.7.8-03 Dup Layers。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Dup Layers`。预期：输出以 `Duplicate layer names: N` 开头，有重复时按 comp 分组。
- [ ] V6.7.8-04 Long Items。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Long Items`。预期：输出以 `Long item names: N | maxLength=60` 开头。
- [ ] V6.7.8-05 Long Layers。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Long Layers`。预期：输出以 `Long layer names: N | maxLength=60` 开头。
- [ ] V6.7.8-06 Non-ASCII。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Non-ASCII`。预期：输出以 `Non-ASCII names: N` 开头，包含中文或其他非 ASCII item/layer。
- [ ] V6.7.8-07 Empty Names。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Empty Names`。预期：输出以 `Empty names: N` 开头，`0` 合法。
- [ ] V6.7.8-08 Unused Comps。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Unused Comps`。预期：输出以 `Comps not used as precomps: N` 开头，包含 comp id/name/layer count。
- [ ] V6.7.8-09 Single Layer。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Single Layer`。预期：输出以 `Single-layer comps: N` 开头，包含 comp id/name/layer count。
- [ ] V6.7.8-10 Name Summary。路径：`AE > TaoAtom（重构ing 主面板 > Tools > Name Summary`。预期：输出以 `Name summary` 开头，包含 item/layer/nonAscii/empty/max length 表。

## 13. 可选最终回归抽查

如果时间允许，建议再抽查 V6.7.0 已通过的核心工具：
- `AE > TaoAtom（重构ing 主面板 > Tools > Fonts`
- `AE > TaoAtom（重构ing 主面板 > Tools > Overview`
- `AE > TaoAtom（重构ing 主面板 > Tools > Layers`
- `AE > TaoAtom（重构ing 主面板 > Tools > Search project`
- `AE > TaoAtom（重构ing 主面板 > Tools > Expressions`
- `AE > TaoAtom（重构ing 主面板 > Tools > Tree`
- `AE > TaoAtom（重构ing 主面板 > Tools > Props`
- `AE > TaoAtom（重构ing 主面板 > Tools > Keyframes`
- `AE > TaoAtom（重构ing 主面板 > Tools > Checkpoints Create/List/Revert/Prune`
- `AE > TaoAtom（重构ing 主面板 > Tools > Preview Now / Preview Range / Preview Times`

## 14. 失败时建议贴回的信息

每个失败项请尽量贴：
- 点击路径
- AE 当前 active comp 名称
- 是否选中了图层
- log/result 区完整输出
- 如果面板弹错，贴完整 stack trace
- 如果导出失败，贴 `.tool-exports` 路径和文件是否生成

# TaoAtom 全量验收矩阵

更新时间：2026-03-29  
验收基准：
- [拆解文档-总\\_core_doc_intro.md](D:\TaoAtom\拆解文档-总\_core_doc_intro.md)
- [拆解文档-总\\拆解文档-细\\00_索引.md](D:\TaoAtom\拆解文档-总\拆解文档-细\00_索引.md)
- [拆解文档-总\\拆解文档-细\\15_面板Bundle完整抽取_main-BU1GkxJn.md](D:\TaoAtom\拆解文档-总\拆解文档-细\15_面板Bundle完整抽取_main-BU1GkxJn.md)

## 1. CEP 壳与页面入口

| 验收项 | 参考依据 | 当前状态 | 处理结果 |
| --- | --- | --- | --- |
| 双扩展结构：主面板 + 设置窗 | `01_CSXS_manifest.xml.md` | 已存在双扩展，但几何尺寸偏大 | 已补齐：保留双扩展，尺寸收紧到参考结构口径 |
| 主面板入口是薄壳 HTML | `02_index.html.md` | 原 `index.html` 内联完整 UI 与样式 | 已补齐：`index.html` 改为 preload + 最小首屏样式 + `assets/main.js` |
| 设置窗入口是薄壳 HTML | `03_settings.html.md` | 原 `settings.html` 内联完整 UI 与样式 | 已补齐：`settings.html` 改为 preload + 最小首屏样式 + `assets/settings.js` |
| 独立 dashboard/devtools 页面 | `00_索引.md`、`18_dashboard-DoPRRmSM_完整原始.js` | 缺失 | 已补齐：新增 `dashboard.html` + `assets/dashboard.js` + `assets/dashboard.css` |
| bundle 入口拆分 | `02_index.html.md`、`03_settings.html.md`、`18_dashboard-DoPRRmSM_完整原始.js` | 原先只有单 `app.js` 入口 | 已补齐：新增 `assets/main.js`、`assets/settings.js`、`assets/dashboard.js` 三入口 |

## 2. JSX 模块与加载顺序

| 验收项 | 参考依据 | 当前状态 | 处理结果 |
| --- | --- | --- | --- |
| `Main.jsx -> Polyfills.jsx -> ModalBridge.jsx -> JSON.jsx -> Logger.jsx -> AEKnowledgeExtractorV2.jsx -> Checkpoints.jsx -> Fonts.jsx` | `_core_doc_intro.md` 第 4 节 | 已按该顺序加载 | 已对齐：保持原顺序不变 |
| 增强模块不破坏核心加载序 | `_core_doc_intro.md`、`00_索引.md` | 额外存在 `ImageImport.jsx / ProjectTools.jsx / RunTelemetry.jsx / PreviewFrames.jsx` | 已对齐：保留增强模块，并在 `Main.jsx` 标注为核心顺序之后的增强层 |

## 3. JSX 对外契约

| 验收项 | 参考依据 | 当前状态 | 处理结果 |
| --- | --- | --- | --- |
| `__CEP_CONFIG__` 全局配置 | `_core_doc_intro.md` 第 5 节 | 已存在 | 已对齐 |
| `fr-modal` 事件桥 | `_core_doc_intro.md` 第 5 节、`08_jsx_ModalBridge.jsx.md` | 已存在 | 已对齐 |
| `config.eventPrefix + ".log"` 与 `".error"` | `_core_doc_intro.md` 第 5 节、`11_jsx_Logger.jsx.md` | 已存在 | 已对齐 |
| `atom_createCheckpoint / atom_revertToCheckpoint / atom_listCheckpoints / atom_projectDirty / atom_saveProject` | `_core_doc_intro.md` 第 5 节、`13_jsx_Checkpoints.jsx.md` | 已存在 | 已对齐 |
| `CEP_Extractor.run` | `_core_doc_intro.md` 第 5 节、`12_jsx_AEKnowledgeExtractorV2.jsx.md` | 已存在 | 已对齐 |
| `Atom_getFontsJSON` | `_core_doc_intro.md` 第 5 节、`14_jsx_Fonts.jsx.md` | 已存在 | 已对齐 |

## 4. 面板会话与提示词语义

| 验收项 | 参考依据 | 当前状态 | 处理结果 |
| --- | --- | --- | --- |
| 主面板聊天优先，不再靠 HTML 并列主输出区 | `15_面板Bundle完整抽取_main-BU1GkxJn.md` 会话与消息渲染相关章节 | 旧实现仍带调试输出壳残留 | 已补齐：主入口壳只挂聊天主视图，调试输出下沉到隐藏调试槽 |
| `send / replace / branch / revert checkpoint / stop` 五条显式路径 | `15_面板Bundle完整抽取_main-BU1GkxJn.md` 第 6 节 `YV(messages, mode)` | 已部分具备 | 已补齐：主面板与消息级入口继续走这五条显式路径 |
| 分支/改写任务有独立操作语义块 | `15_面板Bundle完整抽取_main-BU1GkxJn.md` 第 6 节 | 原先 prompt 里没有显式操作块 | 已补齐：新增 `<conversation_operation>`，区分续聊 / 改写 / 分支 |
| 简单任务轻量模式 | `15_面板Bundle完整抽取_main-BU1GkxJn.md` 提示词与工具语义章节 | 原先容易误入重型 AE 链路 | 已增强：保留轻量模式，并进一步收紧 replay 与任务分类 |
| 分支/回退场景避免全量重探查 | `15_面板Bundle完整抽取_main-BU1GkxJn.md`、运行日志验收要求 | 原先易出现上下文过肥与深度属性扫描 | 已增强：初始化说明增加分支/回退约束，重放预算与检查点回放收紧 |
| `<available_skills>` 作为稳定 prompt 块 | `15_面板Bundle完整抽取_main-BU1GkxJn.md` 第 7 节 `Ab(skills[])` | 已存在 | 已对齐 |

## 5. MCP / AE 工具面

| 验收项 | 参考依据 | 当前状态 | 处理结果 |
| --- | --- | --- | --- |
| `initialize_session` / `project_overview` / `list_layers` / `scan_property_tree` / `get_properties` / `get_keyframes` / `preview_frames` / `run_extendscript` / `revert_checkpoint` 等核心工具 | `15_面板Bundle完整抽取_main-BU1GkxJn.md` 第 9 节 MCP 工具白名单 | 已存在 | 已对齐 |
| `initialize_session` 文本职责与 AE 工作约束 | `15_面板Bundle完整抽取_main-BU1GkxJn.md` 第 2、5、9 节 | 已存在，但对 branch/rewind 的限制不够 | 已补齐：补入分支/回退时避免全量重探查的指令 |
| 历史裁剪与重放预算控制 | `15_面板Bundle完整抽取_main-BU1GkxJn.md` 第 1、6、8 节 | 已有基础预算控制，但 branch 仍偏重 | 已增强：初始化和重放默认数继续压缩，branch/replace 再额外收紧 |

## 6. dashboard / devtools 辅助页

| 验收项 | 参考依据 | 当前状态 | 处理结果 |
| --- | --- | --- | --- |
| 独立调试目标页 | `18_dashboard-DoPRRmSM_完整原始.js` | 缺失 | 已补齐：新增独立 `dashboard.html` 页面 |
| Dev / Prod 目标分组 | `18_dashboard-DoPRRmSM_完整原始.js` | 缺失 | 已补齐：按 `env` 分组渲染目标按钮 |
| 调试目标切换与 iframe 容器 | `18_dashboard-DoPRRmSM_完整原始.js` | 缺失 | 已补齐：点击目标后刷新 `debugUrl` 并更新 iframe |
| 从主系统可打开 dashboard | 辅助页职责要求 | 缺少入口 | 已补齐：设置窗 Runtime 区新增 `打开 DevTools` 入口 |

## 结论

当前 TaoAtom 已按拆解文档完成这一轮结构强对齐的基础落地：
- CEP 入口层：已重建为参考同类薄壳结构
- JSX 契约：已保持兼容并明确核心/增强边界
- 面板语义：已继续向 `YV / MCP / initialize_session` 对齐
- dashboard/devtools：已补齐为独立页面

本矩阵中的每项均已给出明确处理结果，不保留“待确认”状态。

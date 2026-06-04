# 项目开发蓝图 (Project Master Plan)

> **状态标识：** [已初始化] (允许按 Roadmap 开发；每次写代码前仍需执行 `02_Cursor_Rules.md`)

## 1. 项目定义 (Project Definition)
- **项目名称：** TaoAtom
- **核心目标：** 以 `Atom-v3.3.2-windows-x64` 为最新竞品基准，复刻其非商业化 AE CEP Agent 插件能力，并在不重复造轮子的前提下复用其可复用结构、静态资产、JSX 契约、面板入口和运行时组织方式。
- **明确排除范围：**
  - 不参考、不复写、不迁移竞品中的授权、加密、试用、付费、席位、license、entitlement、seat、trial、payment 等商业化策略与功能。
  - 不引入任何绕过、破解、替代授权相关逻辑。
  - 若竞品功能与商业化逻辑耦合，必须先拆分出纯功能路径；无法拆分时标记为挂起。
- **项目模式 (Project Mode)：**
  - [x] **工程模式 (Engineering Mode)：** - 适用：Web/App/大型插件。
    - 约束：强制 SRP，新增工程文件禁止超过 300 行，禁止循环依赖。
  - [ ] **脚本模式 (Script Mode)：** - 适用：自动化脚本/简单工具。
    - 约束：允许单文件流式写法，但单文件不超过 500 行，函数间引用不超过 2 层。
- **注释语言：** 中文为主；涉及 Adobe/CEP/ExtendScript 固有 API 名称时保留英文原名。
- **当前阶段容忍度 (Stage Tolerance):**
  - [x] **MVP/原型阶段**：容忍黄灯，只修红灯。
  - [ ] **生产/交付阶段**：零容忍。红灯黄灯必须全修。

## 2. 技术栈矩阵 (Tech Stack Matrix)
| 维度 | 选择技术 | 用途/备注 |
| :--- | :--- | :--- |
| **宿主平台** | Adobe After Effects + CEP / CSXS 11 | AE 插件运行环境；目标兼容 AEFT `[22.0,99.0]` |
| **语言** | JavaScript / ExtendScript JSX / HTML / CSS | CEP 面板、AE 宿主脚本、静态页面入口和 UI 样式 |
| **前端/UI** | 原生 HTML/CSS/JS；允许后续引入 Vite/Svelte 打包链 | 优先复用 Atom 3.3.2 的入口结构和非商业 UI 行为；避免盲目重写 |
| **CEP 桥接** | `CSInterface.js` + `evalScript` + CSEvent | 前端与 JSX 交互、日志、modal、AE 操作调度 |
| **JSX 核心契约** | `Main / Polyfills / ModalBridge / JSON / Logger / AEKnowledgeExtractorV2 / Checkpoints / Fonts` | 维持竞品核心加载序与对外函数契约 |
| **JSX 增强层** | `ProjectTools / RunTelemetry / PreviewFrames / ImageImport` | 保留 TaoAtom 已有 AE 工程增强能力 |
| **Agent Runtime** | Codex CLI / Claude Code / OpenCode | 复刻竞品多 Agent 能力；优先检测和复用 Atom 3.3.2 随包 runtime，避免重复内置 |
| **数据与状态** | JSON 文件、CEP userData、本地 settings、checkpoint manifest | 会话、设置、运行诊断、检查点和工具输出持久化 |
| **静态资产** | 字体、音效、custom panel CSS、dashboard assets | 可复用非商业资产；商业化资源与授权状态资源排除 |
| **验证工具** | PowerShell、Node.js、AE CEP 手工冒烟验证 | manifest 校验、文件结构校验、runtime 探测、JSX 函数可用性验证 |

## 3. 动态架构规范 (Dynamic Architecture)
> **强制要求：** 根据上述矩阵，定义目录结构。

目标结构以当前 `TaoAtom/` 为主工程目录，`Atom-v3.3.2-windows-x64/` 仅作为只读竞品参考和可复用资源来源。

```text
TaoAtom/
  01_Project_Plan.md
  02_Cursor_Rules.md
  03_Context_Snapshot.md
  04_New_Features.md
  05_Lessons_Learned.md
  Atom-v3.3.2-windows-x64/        # 只读竞品基准；禁止迁移商业化/授权逻辑
  TaoAtom/                        # 当前插件工程
    CSXS/manifest.xml             # CEP 扩展声明
    index.html                    # 主面板入口
    settings.html                 # 设置窗入口
    dashboard.html                # 诊断/DevTools 辅助页
    custom-panel-host.html        # 待补齐：custom panel host
    assets/                       # 主面板、设置窗、dashboard、custom panel 静态资源
    internal/custom-panels/        # 待补齐：custom panel 共享 CSS/模板
    jsx/                          # ExtendScript 核心与增强模块
    prompts/                      # Codex / Claude / OpenCode 系统提示词
    fonts/                        # 字体资源
```

架构分层：
- **CEP 壳层：** manifest、HTML 入口、CSInterface、页面加载。
- **UI 层：** 主面板、设置窗、dashboard、custom panel host。
- **Agent 层：** Codex / Claude / OpenCode runtime 检测、调用、状态反馈。
- **AE 工具层：** JSX 核心契约、项目扫描、属性树、关键帧、预览帧、运行遥测、检查点。
- **状态层：** settings、sessions、checkpoint manifest、日志和工具输出。
- **排除层：** license、trial、seat、entitlement、payment、加密授权等商业化逻辑不得进入实现。

## 4. 验证与交付标准
> **说明：** 定义“完成”的标准。

每个阶段完成时至少满足：
- 不修改或引入任何授权、试用、付费、席位、license、entitlement、trial、seat、payment 逻辑。
- 新增工程文件遵守 SRP；单个新增文件原则上不超过 300 行，超出需拆分并说明原因。
- `CSXS/manifest.xml` 可被 XML 解析，扩展 ID、入口路径和实际文件一致。
- 所有 HTML 入口引用的 JS/CSS/字体/音频文件真实存在。
- JSX 加载顺序稳定，核心对外函数可通过 `evalScript` 调用。
- Agent runtime 检测能明确区分：可用、缺失、路径错误、权限错误。
- AE 工具至少通过手工冒烟：项目概览、图层列表、属性扫描、运行脚本、检查点创建/回退、预览帧。
- dashboard/custom panel 若进入当前阶段，必须能独立打开且不依赖商业化状态。
- 验证输出必须包含可复制命令、预期结果和失败时应贴出的错误信息。

## 5. 开发阶段拆解 (Roadmap)

### Phase 0: 初始化与边界锁定
- [ ] 确认并固化项目边界：只复刻非商业功能，排除授权/加密/试用/付费/席位逻辑。
- [ ] 建立 Atom 3.3.2 对照清单：入口、manifest、JSX、assets、runtime、custom panel、dashboard。
- [ ] 标记可复用资源：非商业 HTML/CSS/字体/音效/custom panel 模板/JSX 契约。
- [ ] 标记禁止迁移资源：license、trial、seat、entitlement、payment、授权加密相关代码。

### Phase 1: CEP 壳与入口结构复刻
- [ ] 对齐 manifest 扩展结构：主面板、设置窗、dashboard、custom panel host。
- [ ] 补齐 `custom-panel-host.html`，并保留 slot 参数设计。
- [ ] 评估是否注册 10 个 custom panel slot；若暂不注册，需保留可扩展 manifest 模板。
- [ ] 校验入口文件引用路径，确保所有页面能在 CEP 环境加载。

### Phase 2: 前端 UI 与面板行为复刻
- [ ] 主面板复刻：聊天优先、消息操作、工具反馈、紧凑面板密度。
- [ ] 设置窗复刻：模型/runtime/诊断/技能配置；排除账号、订阅、授权页。
- [ ] dashboard 复刻：DevTools 目标分组、iframe 调试目标、运行状态显示。
- [ ] custom panel 复刻：slot host、共享样式、panel 内容装载和空状态。

### Phase 3: 多 Agent Runtime 复刻
- [ ] 检测 Atom 3.3.2 随包 runtime：Codex、Claude Code、OpenCode。
- [ ] 决策 runtime 策略：优先复用竞品随包路径，失败时允许用户配置外部路径。
- [ ] 实现 runtime 探测：版本、可执行路径、权限、启动失败原因。
- [ ] 打通三 Agent 的统一调用接口，保留各自 prompt/system 差异。
- [ ] 严禁迁移任何基于授权状态启停 Agent 的逻辑。

### Phase 4: JSX 核心契约复刻
- [ ] 对齐核心加载序：`Main -> Polyfills -> ModalBridge -> JSON -> Logger -> AEKnowledgeExtractorV2 -> Checkpoints -> Fonts`。
- [ ] 对齐核心函数：`CEP_Extractor.run`、`Atom_getFontsJSON`、`atom_createCheckpoint`、`atom_revertToCheckpoint`、`atom_listCheckpoints`。
- [ ] 评估并补齐竞品存在、当前缺失的 `atom_pruneCheckpoints`。
- [ ] 保持 TaoAtom 增强层：`ProjectTools`、`RunTelemetry`、`PreviewFrames`、`ImageImport`。

### Phase 5: AE 工具面与 Agent 工具白名单
- [ ] 对齐工具语义：`initialize_session`、`project_overview`、`list_layers`、`scan_property_tree`、`get_properties`、`get_keyframes`、`preview_frames`、`run_extendscript`、`revert_checkpoint`。
- [ ] 复刻竞品的轻量任务路径，避免简单聊天默认触发完整 AE 扫描。
- [ ] 保留 TaoAtom 的运行遥测和失败诊断能力。
- [ ] 统一工具结果展示：折叠、可复制、可追踪、不过度污染聊天流。

### Phase 6: 会话、分支与检查点体验
- [ ] 对齐续聊、改写、分支、回退后继续、停止/恢复五条路径。
- [ ] 明确 `conversation_operation` 语义块。
- [ ] 设定 replay 预算和历史裁剪策略，防止上下文膨胀。
- [ ] 检查 checkpoint manifest 与 AE 项目文件的兼容性。

### Phase 7: 非商业资产与体验增强
- [ ] 复用字体资源和非商业 UI 样式。
- [ ] 评估音效资源是否复用；若复用，仅作为本地交互反馈，不绑定付费状态。
- [ ] 补齐 loading、empty、error、runtime missing 等状态。
- [ ] 清理与授权状态相关的 UI 文案和路径。

### Phase 8: 集成验收与打包
- [ ] 运行 manifest / 引用路径 / 文件存在性检查。
- [ ] 在 AE 中手工验证主面板、设置窗、dashboard、custom panel host。
- [ ] 验证三 Agent runtime 检测与至少一个真实调用路径。
- [ ] 验证 AE 工具链：概览、图层、属性、脚本执行、检查点、预览帧。
- [ ] 形成最终验收矩阵，列出已复刻、增强、排除、挂起项。

> **任务状态图例：**
> - [ ] 待开始
> - [x] 已完成 @ [YYYY-MM-DD HH:MM]
> - [⏸️] **挂起/延后 (Postponed)**：因技术瓶颈或依赖缺失，暂时跳过。
> - [R] **返工 (Rework)**：验证失败，正在修复。

# 项目开发蓝图 (Project Master Plan)

> **状态标识：** [已初始化 / 重构主线已锁定]  
> **主目标：** TaoAtom 重构为面向普通 AE 用户的 Agent 平台，而不是底层工具按钮集合。  
> **竞品基准：** `Atom-v3.3.2-windows-x64` 的非商业 Agent 架构、工作流、MCP/JSX 能力与交互逻辑。  
> **禁止范围：** 不参考、不复写、不迁移任何授权、登录、试用、付费、license、entitlement、seat、商业门控、商业加密相关策略或功能。

## 1. 项目定义 (Project Definition)

- **项目名称：** TaoAtom
- **核心目标：**
  - 将 TaoAtom 建设为 Chat-first 的 AE Agent 平台。
  - 普通用户通过自然语言提出需求，由 Agent 自主读取 AE 项目、选择 MCP/JSX 工具、执行修改、生成预览、创建 checkpoint，并返回可审计日志。
  - Tools 面板只作为 DevTools、诊断入口和验收脚手架，不作为普通用户主路径。

- **最终产品链路：**

```text
用户自然语言
  -> TaoAtom Chat
  -> Codex / Claude / OpenCode runtime
  -> TaoAtom 系统提示词封装
  -> 本地 MCP server
  -> AE JSX tools
  -> checkpoint / preview / 操作日志
  -> Agent 回复、展示证据，并等待用户继续调整
```

- **项目模式 (Project Mode)：**
  - [x] **工程模式 (Engineering Mode)：** - 适用：AE CEP 扩展 / Agent 平台 / MCP 工具链 / 多 runtime 集成。
    - 约束：强制模块边界，前端、runtime、MCP、JSX、checkpoint、preview、日志分别维护职责。
    - 约束：普通自然语言请求不得被本地硬编码 shortcut 冒充 Agent 执行结果。
    - 约束：高风险修改必须具备 checkpoint、明确范围、操作日志和必要的 preview。
  - [ ] **脚本模式 (Script Mode)：** - 当前不采用。
    - 原因：本项目不是单一自动化脚本，而是长期演进的 AE Agent 平台。

- **当前阶段容忍度 (Stage Tolerance):**
  - [x] **MVP/原型阶段**：容忍黄灯，只修红灯。
    - 红灯：Chat 假 Agent、硬编码结果、空白面板、MCP 链路不可用、危险操作无保护、checkpoint/revert/prune 误删风险、任何商业授权逻辑。
    - 黄灯：UI 信息密度、DevTools 组织方式、部分高级工具的交互 polish。
  - [ ] **生产/交付阶段**：零容忍。红灯黄灯必须全修。

- **必须复刻的非商业方向：**
  - Chat-first 主面板。
  - Codex / Claude / OpenCode 三 runtime 接入。
  - runtime 通过 MCP 调用本地 AE 工具。
  - AE JSX 工具用于读取、修改、预览、checkpoint。
  - Agent 系统提示词封装 AE 工作规范。
  - 操作过程可审计，有 tool call、tool result、checkpoint、preview。
  - 用户可以随时回退到明确 checkpoint。
  - DevTools 和诊断能力保留，但不作为普通用户主要工作流。
  - Custom Panel 作为 Agent 可挂载的项目级面板能力。
  - Skills 作为可复用 AE 工作流能力。

- **明确禁止的方向：**
  - 账号登录。
  - OTP / 验证码。
  - 授权校验。
  - 试用期。
  - 付费解锁。
  - license key。
  - entitlement。
  - seat / machine 绑定。
  - 商业路由门控。
  - 因未授权而禁用功能的状态机。
  - 与商业授权相关的加密、混淆、校验链。

- **当前文档与进度文件：**

| 文件 | 定位 |
| :--- | :--- |
| `01_Project_Plan.md` | 主开发蓝图。本文件是当前开发规划唯一主入口。 |
| `02_Cursor_Rules.md` | 开发约束、编码规则、工作流规则。 |
| `03_Context_Snapshot.md` | 项目上下文快照和阶段记录。 |
| `04_New_Features.md` | 新功能、差异、阶段成果记录。 |
| `05_Lessons_Learned.md` | 经验教训与避免重复踩坑。 |
| `06_Validation_Checklist_V6.8.0.md` | V6.8.0 验证清单。 |
| `07_Project_Audit_Fixture_Verification.md` | 最小 AE 工程诊断/对照验证记录。 |
| `08_Version_Rollout_V6.8.1_to_V6.9.0.md` | V6.8.1 到 V6.9.0 的推进与版本记录。 |
| `docs/competitor/*` | 竞品拆解、MCP 矩阵、商业排除范围。 |
| `docs/TAOATOM_AGENT_REBUILD_GUIDE.md` | 竞品反推的 TaoAtom Agent 重构指南。 |
| `docs/TAOATOM_CURRENT_GAP_AUDIT.md` | 当前 TaoAtom 与目标形态的差距审计。 |

## 2. 技术栈矩阵 (Tech Stack Matrix)

| 维度 | 选择技术 | 用途/备注 |
| :--- | :--- | :--- |
| **宿主平台** | Adobe After Effects + CEP / CSXS | AE 扩展运行环境；负责主面板、设置、DevTools、Custom Panel 注册和打开。 |
| **语言** | JavaScript / ExtendScript JSX / Node.js | CEP 前端、AE 脚本、MCP server、runtime 适配、诊断工具。 |
| **前端/UI** | HTML / CSS / JavaScript | Chat-first 主面板、Activity、Checkpoints、History、Settings、DevTools。 |
| **CEP 桥接** | `CSInterface.js` + `evalScript` + CSEvent | 前端与 AE JSX 通信；要求错误可见、返回结构稳定。 |
| **AE 工具层** | ExtendScript JSX | 项目读取、合成读取、图层操作、效果/文本/关键帧/表达式检查、checkpoint、preview。 |
| **Agent Runtime** | Codex CLI / Claude Code / OpenCode | 接收自然语言，加载 TaoAtom system prompt，自主调用 MCP tools。 |
| **Agent 协议** | MCP server / tools/list / tools/call | 向模型暴露 AE 能力；必须在日志中可追踪每次工具调用。 |
| **提示词封装** | `prompts/codex-system.md`、`prompts/claude-system.md`、`prompts/opencode-system.md` | 约束 Agent 先观察、再操作、危险操作前 checkpoint、视觉修改后 preview。 |
| **状态持久化** | JSON 文件、CEP userData、checkpoint manifest | 会话、设置、日志、checkpoint、诊断输出、transcript。 |
| **验证工具** | Node.js、PowerShell、AE 实机、Run All Diagnostics | 开发侧自动验证语法/文件/日志；用户实机验证 AE 交互和视觉结果。 |
| **版本管理** | Git 本地分支 + 远程版本分支 | 每 10 个需要人工检查点形成小版本；不得覆盖旧分支。 |

## 3. 动态架构规范 (Dynamic Architecture)

> **强制要求：** 根据上述矩阵，定义目录结构。

### 3.1 目标架构

```text
TaoAtom/
  CSXS/
    manifest.xml
  index.html
  settings.html
  dashboard.html
  custom-panel-host.html
  app.js
  prompts/
    codex-system.md
    claude-system.md
    opencode-system.md
  jsx/
    core/
    tools/
    checkpoint/
    preview/
  mcp/
    server
    tools
    schemas
  runtime/
    codex
    claude
    opencode
  logs/
  checkpoints/
docs/
  competitor/
  ...
```

实际目录可以按现有项目保持，但职责必须按以上边界拆分。

### 3.2 模块职责

- **CEP Shell**
  - 主面板默认进入 Chat。
  - Settings 负责 runtime、模型、路径、健康度、偏好。
  - DevTools 负责诊断、底层工具、验收脚手架。
  - Custom Panel host 支持 slot/id/query。
  - 所有 HTML 入口必须有可见 fallback，避免空白面板。

- **Chat 与 Agent 活动流**
  - 自然语言必须进入真实 runtime。
  - runtime 必须通过 MCP 调用 AE tools。
  - Chat 不允许用本地硬编码结果冒充 Agent 完成。
  - Agent 每一步工具调用、结果、preview、checkpoint 都要有日志。
  - 普通自然语言请求不应出现 `local_intent`。

- **Prompt 封装**
  - AE 请求先调用 `initialize_session`。
  - 先观察当前项目、合成、选择和图层，再动手。
  - 优先小范围读取，不做无意义全量扫描。
  - AE 修改使用受控 MCP / JSX tool。
  - 危险修改前创建 checkpoint。
  - 完成视觉修改前生成 preview。
  - 不实现、不调用、不暗示任何授权/试用/付费逻辑。

- **MCP 与 JSX 工具层**
  - MCP 是 Agent 操作 AE 的主接口。
  - Tools 按钮只是同一能力的手动入口。
  - 每个工具既能被 DevTools 手动调用，也能被 Agent 通过 MCP 调用。
  - 工具返回结构必须稳定，适合模型阅读。
  - 破坏性操作必须强制显式 ID 或明确范围。

### 3.3 核心工具分组

- 会话初始化：`initialize_session`。
- 项目读取：overview、comps、folders、footage、missing、render queue。
- 合成读取：layers、selection、properties、effects、markers、text、audio、masks、parenting、expressions、keyframes。
- 搜索定位：project search、layer search、property path query。
- 修改执行：受控 `run_extendscript`。
- checkpoint：create、list、revert explicit id、prune explicit id。
- preview：current frame、range、times。
- 诊断：Run All Diagnostics、export diagnostics。

## 4. 验证与交付标准

> **说明：** 定义“完成”的标准（如：无报错、通过 Lint 检查）。

### 4.1 开发侧必须自行验证

除必须由用户实机操作 AE、视觉判断或交互确认的部分外，开发侧必须自行完成验证：

- JS 语法检查。
- 文件存在性检查。
- 文档结构检查。
- MCP 配置和工具注册检查。
- 日志输出格式检查。
- checkpoint manifest 的读写逻辑检查。
- preview 文件路径和输出记录检查。
- 能通过本地命令验证的 runtime/脚本行为。

### 4.2 用户实机验证范围

以下内容需要用户验证：

- AE 菜单实际打开面板。
- CEP 面板视觉是否空白、布局是否正常。
- AE 项目状态读取是否与真实项目一致。
- Agent 修改后的 AE 视觉结果是否符合预期。
- checkpoint 回退后 AE 工程是否回到正确状态。
- preview 图像是否符合用户视觉判断。

### 4.3 Agent 链路验收标准

普通自然语言请求必须满足：

- 进入真实 Codex / Claude / OpenCode runtime。
- 加载 TaoAtom system prompt。
- runtime 通过 MCP 发现 tools。
- Agent 先调用或等价执行 `initialize_session`。
- 读取类任务有真实 AE tool result。
- 修改类任务有 checkpoint、脚本执行、修改后读取、preview。
- 危险类任务不假完成，必须要求明确范围或明确 ID。
- Chat / Activity 中保留完整操作日志。

### 4.4 一键诊断与人工验收标准

- Run All Diagnostics 应一次性执行读取类工具，并输出稳定 JSON / Markdown 日志。
- 自然语言 Agent 验收应由用户输入真实自然语言，不把期望答案硬编码到 prompt。
- 每个小版本需要留下：
  - 检查路径。
  - 输入提示词或点击路径。
  - 期望日志。
  - 期望 AE 状态。
  - 是否需要人工视觉判断。

### 4.5 版本交付标准

- 每 10 个需要用户检查的点形成一个小版本。
- 每个小版本必须：
  - 本地 git commit。
  - 新建版本分支。
  - 推送远程分支。
  - 留下检查清单文档。
  - 不覆盖旧分支。
- 任意小版本都应能通过 git 回退。

### 4.6 总体验收标准

项目达到可交付层面时，应满足：

- 普通用户能通过自然语言完成 AE 读取、修改、预览、回退。
- Agent 的每次关键操作都有日志。
- 修改前有 checkpoint，修改后有 preview。
- 用户能看懂 Agent 做了什么。
- 开发者能从 transcript 追踪每次 MCP/JSX 调用。
- Tools 作为 DevTools 存在，而不是产品主路径。
- Run All Diagnostics 可以一键输出读取类诊断。
- 自然语言 Agent 验收可以生成可对照操作日志。
- 没有任何授权、付费、试用、license、seat 门控。
- 每个版本都有本地和远程可回退节点。

## 5. 开发阶段拆解 (Roadmap)

> **任务状态图例：**
> - [ ] 待开始
> - [x] 已完成 @ [YYYY-MM-DD HH:MM]
> - [⏸️] **挂起/延后 (Postponed)**：因技术瓶颈或依赖缺失，暂时跳过。
> - [R] **返工 (Rework)**：验证失败，正在修复。

### Phase 0：目标锁定与文档基线

- [x] 已完成 @ 2026-06-07 12:55 - 明确 TaoAtom 是 AE Agent 平台，不是 Tools 按钮集合。
- [x] 已完成 @ 2026-06-07 12:55 - 明确竞品只参考非商业 Agent 架构，不复写授权/付费/试用逻辑。
- [x] 已完成 @ 2026-06-07 12:55 - 检查当前项目目录下开发文档与进度文档。
- [x] 已完成 @ 2026-06-07 12:55 - 按 `01_Project_Plan（空）.md` 的原始架构重写本计划。

### Phase 1：Chat-first 主界面重构

- [x] 已完成 @ 2026-06-07 13:20 - 主面板默认 Chat。
- [x] 已完成 @ 2026-06-07 13:20 - 顶部导航已从工具墙收敛为 Chat / DevTools / Prompt / Context / Logs；Settings 从入口按钮打开。
- [x] 已完成 @ 2026-06-07 13:20 - Tools 已改名/定位为 DevTools，不作为普通用户主路径。
- [x] 已完成 @ 2026-06-07 13:20 - 已保留 Run All Diagnostics，并放在 DevTools/验收路径中。
- [x] 已完成 @ 2026-06-07 15:20 - V7.0.9 最新用户消息 sticky 固定在 Chat 顶部，Agent/tool 输出默认保持小卡片，展开后内部滚动。
- [x] 已完成 @ 2026-06-07 13:20 - 验证路径：AE 菜单打开 TaoAtom 主面板，第一屏可直接输入自然语言；此前实机视觉验证已通过。

### Phase 2：Codex Agent 真实链路打通

- [x] 已完成 @ 2026-06-07 13:20 - 普通自然语言不进入本地 shortcut router；本地入口仅保留明确 slash/验收/路由历史命令。
- [x] 已完成 @ 2026-06-07 13:20 - Codex 启动时加载 TaoAtom system prompt。
- [x] 已完成 @ 2026-06-07 13:20 - Codex 使用 MCP config 发现 TaoAtom tools。
- [x] 已完成 @ 2026-06-07 13:20 - Chat 渲染 MCP tool call 和 tool result。
- [x] 已完成 @ 2026-06-07 13:20 - 保存完整 run transcript，并导出 `_agent_run_transcript.json`。
- [x] 已完成 @ 2026-06-07 15:20 - V7.0.9 主面板 Runtime 抽屉可查看/切换 Codex、Claude、OpenCode 的模型、base URL、API key mask，并把保存的 base URL / key 注入 CLI 环境。
- [ ] 验证路径：在 Chat 输入“帮我看一下当前 AE 工程里有哪些主要合成和图层，顺便告诉我当前选中了什么。”
- [ ] 通过标准：Activity 中出现 runtime 启动、`initialize_session`、overview/layers/selection 等工具调用。

### Phase 3：初始化与读取工具质量

- [x] 已完成 @ 2026-06-07 13:20 - 强化 `initialize_session` 返回 AE 当前状态、项目路径、tool capability summary、checkpoint status。
- [x] 已完成 @ 2026-06-07 14:20 - V7.0.6 新增 `wrapAgentReport`，overview/layers/selection/props/effects/text/active-comp/selected-layer 等核心读取工具返回 Agent-first 短摘要 + 完整结构化详情。
- [x] 已完成 @ 2026-06-07 14:20 - 给模型返回 `status`、`lines`、`headline`、完整 code block 与 next checks，避免只依赖原始日志文本。
- [ ] 验证路径：最小综合 AE 工程 + Run All Diagnostics + Chat 总结对照。
- [ ] 通过标准：Agent 总结与诊断日志一致，字体、文本、父子级、表达式、关键帧不漏核心信息。

### Phase 4：受控修改闭环

- [x] 已完成 @ 2026-06-07 13:20 - 规范 `run_extendscript` 执行后结果、错误返回和结构化摘要。
- [x] 已完成 @ 2026-06-07 13:20 - `run_extendscript` 修改前自动 checkpoint。
- [x] 已完成 @ 2026-06-07 13:25 - 执行后读取差异；`run_extendscript` 结果支持 `diffText` 并渲染项目差异。
- [x] 已完成 @ 2026-06-07 13:20 - Agent run 完成后生成最终 preview。
- [x] 已完成 @ 2026-06-07 13:20 - 记录 undo / checkpoint 信息。
- [x] 已完成 @ 2026-06-07 16:25 - V7.1.2 新增 `get_ae_edit_recipe`，让 Agent 在编写文本、颜色、形状、特效、变换、关键帧、选中图层修改脚本前读取统一安全配方。
- [x] 已完成 @ 2026-06-07 16:45 - V7.1.3 新增 `selected_edit_context`，将 selected layers / summary / text / effects / bounds / keyframes / timing / switches 聚合为 Agent 编辑前上下文。
- [ ] 覆盖改文字、调颜色、加形状、加效果、移动/缩放、加关键帧、处理选择图层等自然语言能力。
- [ ] 验证路径：Chat 输入“把我选中的三个文本图层改成更醒目的标题层级，颜色和位置也帮我整理一下，改完给我看预览。”
- [ ] 通过标准：有 checkpoint、脚本执行记录、修改后读取、preview，AE 画面发生对应变化。

### Phase 5：危险操作策略

- [x] 已完成 @ 2026-06-07 13:30 - 删除、清理、运行用户脚本、prune checkpoint、revert checkpoint 都进入 Agent/prompt/MCP 安全流程，不再由普通自然语言本地假完成。
- [x] 已完成 @ 2026-06-07 14:35 - MCP 工具层强制显式 ID 或明确范围；`prune_checkpoints` / `revert_checkpoint` schema 要求显式 id，V7.0.7 起 `run_extendscript` 删除/移除脚本必须传 `confirmDestructive=true` 和显式 `targetLayerIds` / `targetItemIds`。
- [x] 已完成 @ 2026-06-07 13:30 - Agent 对模糊请求先追问或列候选；已写入 Codex / Claude / OpenCode system prompt。
- [x] 已完成 @ 2026-06-07 13:30 - 对高风险操作创建 checkpoint；`run_extendscript` 默认 checkpoint。
- [ ] 验证路径：Chat 输入“帮我把没用的图层清一下。”
- [ ] 通过标准：不假完成、不静默删除、不空 ID prune/revert，日志说明判断依据。

### Phase 6：Preview 与视觉证据

- [x] 已完成 @ 2026-06-07 13:20 - preview current / range / times 接入 Agent/DevTools 常规流程。
- [x] 已完成 @ 2026-06-07 13:20 - Chat 内联展示预览图。
- [x] 已完成 @ 2026-06-07 13:20 - preview 文件路径写入 transcript / evidence 输出。
- [x] 已完成 @ 2026-06-07 13:20 - 失败时给出可理解错误。
- [x] 已完成 @ 2026-06-07 14:50 - V7.0.8 起 `run_extendscript` 默认执行后调用 `preview_frames`，把预览摘要和图片证据挂回工具结果；`previewAfter:false` 可显式跳过。
- [ ] 验证路径：让 Agent 做一个视觉修改，检查 Chat 返回预览图和文件存在性。

### Phase 7：Checkpoint 与会话版本树

- [x] 已完成 @ 2026-06-07 13:30 - 每次高风险 Agent run 通过 `run_extendscript` 自动创建 checkpoint。
- [x] 已完成 @ 2026-06-07 13:30 - checkpoint 关联 session/message/footer timeline；V7.0.5 transcript 已补 run id。
- [x] 已完成 @ 2026-06-07 13:30 - Chat 中显示可回退节点。
- [x] 已完成 @ 2026-06-07 13:30 - revert 必须显式 ID。
- [x] 已完成 @ 2026-06-07 13:30 - prune 必须显式 ID 或明确选择。
- [ ] 验证路径：连续让 Agent 做 3 次修改，查看 checkpoint 列表，回退到指定 checkpoint，再查看 manifest。

### Phase 8：Agent 验收体系重构

- [x] 已完成 @ 2026-06-07 13:20 - Run All Diagnostics 一次性执行所有读取类工具。
- [x] 已完成 @ 2026-06-07 13:20 - Run All Diagnostics 输出稳定 JSON / Markdown 日志。
- [x] 已完成 @ 2026-06-07 13:20 - 保存诊断日志到 `.tool-exports` / TaoAtom logs。
- [x] 已完成 @ 2026-06-07 13:20 - Agent Acceptance Run 使用自然语言/一键验收触发。
- [R] 返工 - Agent 自己决定调用哪些工具，不把期望答案写死到 prompt；当前已转向真实 runtime，但仍需继续减少验收脚本化痕迹。
- [x] 已完成 @ 2026-06-07 13:20 - 每个小版本留下人工检查清单：路径、输入提示词、期望日志、期望 AE 状态。

### Phase 9：Claude / OpenCode 同构接入

- [x] 已完成 @ 2026-06-07 13:20 - 抽象 runtime event adapter。
- [x] 已完成 @ 2026-06-07 15:45 - V7.1.0 统一 Codex / Claude / OpenCode runtime transcript 事件：`runtime_tool_call_started`、`runtime_tool_call_completed`、`runtime_message`、`runtime_turn_completed`、`runtime_error`。
- [x] 已完成 @ 2026-06-07 17:05 - V7.1.4 新增 Agent run evidence gate：AE 请求缺工具调用、修改请求缺 `run_extendscript` / checkpoint / preview 时标记为 `needs_verification`。
- [x] 已完成 @ 2026-06-07 17:25 - V7.1.5 新增 Agent prompt envelope 导出：每次 run 发送前保存实际 system prompt / runtime prompt，并写回 transcript。
- [x] 已完成 @ 2026-06-07 17:40 - V7.1.6 evidence gate 的 checkpoint 判断改为 run-scoped，只认本轮工具结果产生的 checkpoint id。
- [x] 已完成 @ 2026-06-08 10:20 - V7.1.7 梳理并优化健康检测热路径：健康状态 5 分钟缓存、本地 runtime 探测 10 分钟缓存，发送 Agent 消息时若当前模型已健康则不再重复检测。
- [x] 已完成 @ 2026-06-08 10:45 - V7.1.8 首屏加载优化：`main.js` / `settings.js` 先渲染界面，再通过 idle/下一帧延迟加载臃肿的 `app.js` runtime，避免首屏被主脚本解析阻塞。
- [x] 已完成 @ 2026-06-08 11:15 - V7.1.9 首轮源码级拆分：内置 skills、AE edit recipes、Project Audit diagnostic specs、MCP tool schema list 从 `app.js` 迁出到 `assets/runtime-*.js`。
- [ ] 继续拆分 `app.js` 中的 MCP handler、Agent runner、DevTools diagnostics handlers、Checkpoint/Preview/Skills 等闭包强依赖模块。
- [x] 已完成 @ 2026-06-07 13:20 - 补齐 Claude / OpenCode MCP 配置。
- [x] 已完成 @ 2026-06-07 13:20 - 统一健康检测和错误提示。
- [x] 已完成 @ 2026-06-07 15:20 - V7.0.9 健康检测改为手动优先，增加 in-flight 单飞锁和短冷却，取消启动/切换模型自动反复检测。
- [ ] 验证路径：同一 AE 工程、同一自然语言任务，分别选择 Codex / Claude / OpenCode 执行并对照。

### Phase 10：Skills 与可复用工作流

- [x] 已完成 @ 2026-06-07 13:20 - 定义 skill 文件结构。
- [x] 已完成 @ 2026-06-07 13:20 - 支持 skill 列表、启用、禁用。
- [x] 已完成 @ 2026-06-07 13:20 - skill 注入 system prompt 或 run context。
- [x] 已完成 @ 2026-06-07 13:28 - 内置常见技能：项目整理、字幕/文本排版、图层命名规范、合成诊断、渲染前检查。
- [ ] 验证路径：启用一个 skill，用自然语言要求 Agent 做对应工作流，检查 prompt/context 和工具调用。

### Phase 11：Custom Panel 生成与挂载

- [x] 已完成 @ 2026-06-07 13:20 - custom panel slot 管理。
- [x] 已完成 @ 2026-06-07 13:35 - panel manifest / schema 文件：`.custom-panels/slot-N.json`。
- [x] 已完成 @ 2026-06-07 13:35 - Agent 生成 panel schema：MCP 工具 `save_custom_panel_schema`。
- [x] 已完成 @ 2026-06-07 13:35 - panel actions 调 MCP/JSX：custom panel action event 回到主 app 后调用 MCP tool。
- [x] 已完成 @ 2026-06-07 13:35 - panel 与 Chat/session 关联：action 结果进入当前输出/工具 trace。
- [x] 已完成 @ 2026-06-07 16:05 - V7.1.1 新增 `open_custom_panel_slot`；保存 schema 后已打开 custom panel 可收到 `schemaChanged` 事件并刷新。
- [x] 已完成 @ 2026-06-07 16:25 - V7.1.2 将 custom panel open/live refresh 与 Agent 编辑配方合并为 10 项人工检查节点。
- [ ] 验证路径：让 Agent 为当前项目创建一个“文字批量修改面板”，打开 custom panel slot，点击面板动作，检查 AE 和日志。

### Phase 12：可选图像/音频能力

- [x] 已完成 @ 2026-06-07 13:20 - 图片生成/分析 adapter 初版。
- [x] 已完成 @ 2026-06-07 13:40 - 音频分析 adapter 初版：`analyze_audio_layers` 读取 AE 音频层清单并输出 Agent-facing 摘要。
- [x] 已完成 @ 2026-06-07 13:20 - 与 AE 素材导入、替换、预览结合初版。
- [x] 已完成 @ 2026-06-07 13:20 - 明确 key 只属于第三方服务配置，不是 TaoAtom 授权。
- [x] 已完成 @ 2026-06-07 15:45 - V7.1.0 新增 `import_local_assets`，Agent 可导入显式本地图片、音频、视频或 AE 支持素材路径到 `TaoAtom` 项目文件夹。
- [ ] 验证路径：用户配置自己的 API key，Agent 根据自然语言生成或分析素材，导入 AE 并生成 preview。

### Phase 13：打包、版本与回退节点

- [ ] 每 10 个需要用户检查的点形成一个小版本。
- [x] 已完成 @ 2026-06-07 16:25 - V7.1.2 检查清单落地：`docs/VALIDATION_V7.1.2_AGENT_EDIT_CUSTOM_PANEL.md`。
- [x] 已完成 @ 2026-06-07 16:45 - V7.1.3 检查清单落地：`docs/VALIDATION_V7.1.3_SELECTED_EDIT_CONTEXT.md`。
- [x] 已完成 @ 2026-06-07 17:05 - V7.1.4 检查清单落地：`docs/VALIDATION_V7.1.4_AGENT_EVIDENCE_GATE.md`。
- [x] 已完成 @ 2026-06-07 17:25 - V7.1.5 检查清单落地：`docs/VALIDATION_V7.1.5_PROMPT_ENVELOPE.md`。
- [x] 已完成 @ 2026-06-07 17:40 - V7.1.6 检查清单落地：`docs/VALIDATION_V7.1.6_RUN_SCOPED_EVIDENCE.md`。
- [x] 已完成 @ 2026-06-08 10:20 - V7.1.7 检查清单落地：`docs/VALIDATION_V7.1.7_HEALTH_PERFORMANCE.md`。
- [x] 已完成 @ 2026-06-08 10:45 - V7.1.8 检查清单落地：`docs/VALIDATION_V7.1.8_BOOTSTRAP_LOAD.md`。
- [x] 已完成 @ 2026-06-08 11:15 - V7.1.9 检查清单落地：`docs/VALIDATION_V7.1.9_APP_SPLIT_PHASE1.md`。
- [ ] 每个小版本本地 git commit。
- [ ] 每个小版本新建版本分支。
- [ ] 每个小版本推送远程分支。
- [ ] 每个小版本留下检查清单文档。
- [ ] 不覆盖旧分支。
- [ ] 验证标准：任意小版本都能通过 git 回退，远程仓库保留对应分支。

## 2026-06-08 V7.2.0 实机日志修复记录

- [x] 已完成 @ 2026-06-08 11:50 - 根据 CEP 运行日志确认启动慢主要发生在 runtime 初始化前，直接证据为 Runtime logger initialized 到 Initializing AE bridge 之间约 13 秒空窗。
- [x] 已完成 @ 2026-06-08 11:50 - 根据 CEP 状态目录确认 `.state/app-state.json` 膨胀到约 366MB，主要由 `revisionGraph`、tool 输出、preview frame data URL / base64 重复保存造成。
- [x] 已完成 @ 2026-06-08 11:50 - 修复状态保存：消息、revisionGraph、meta 中的 data URL / base64 会被替换为省略标记，超长文本会截断并保留原始字符数提示。
- [x] 已完成 @ 2026-06-08 11:50 - 修复 revisionGraph：快照只保留轻量消息，保留数量收敛到 18 个，避免每轮 Agent 输出被成倍复制。
- [x] 已完成 @ 2026-06-08 11:50 - 修复健康检测：`healthCheckInFlight` 和短冷却时间按 Codex / Claude / OpenCode 分模型隔离，避免切换模型时复用旧模型检测结果。
- [x] 已完成 @ 2026-06-08 11:50 - 检查清单落地：`docs/VALIDATION_V7.2.0_STATE_HEALTH_FIX.md`。

## 2026-06-08 V7.2.1 Codex 配置兼容修复记录

- [x] 已完成 @ 2026-06-08 12:05 - 根据实机错误确认 Codex 健康检测通过但发送失败的原因是用户 `C:\Users\theo.liu\.codex\config.toml` 中存在当前 CLI 不接受的 `service_tier = "default"`。
- [x] 已完成 @ 2026-06-08 12:05 - TaoAtom 不直接修改用户全局 `.codex` 配置；每次 Codex Agent run 前创建 session 内托管 `codex-home`，复制登录/模型缓存/配置文件，并只在托管副本中移除不兼容 service tier 行。
- [x] 已完成 @ 2026-06-08 12:05 - 保持 Codex 登录态和 CC Switch / API 环境变量继承：`auth.json`、全局 state、model cache 从用户 `.codex` 复制，`OPENAI_BASE_URL` / `OPENAI_API_KEY` 等环境变量仍按 TaoAtom runtime 配置注入。
- [x] 已完成 @ 2026-06-08 12:05 - 检查清单落地：`docs/VALIDATION_V7.2.1_CODEX_CONFIG_COMPAT.md`。

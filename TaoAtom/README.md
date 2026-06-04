# TaoAtom

TaoAtom 是一个面向 After Effects 的 CEP 插件，目标不是复刻旧版 Atom 的整套前端，而是保留成熟的宿主能力，并重做一套更轻、更适合高频使用的本地 Agent 工作台。

当前分支为 `V5.0` 方向，核心变化是把面板重构成：

- 主面板：只保留聊天、模型切换、会话切换、实时卡片流
- 二级设置窗：承载运行时、技能库、项目脑图、脚本与项目检查
- 双窗口共享同一份本地状态，便于在 AE 内做完整闭环

## V5.0 当前结构

- [index.html](/D:/TaoAtom/index.html)
  主面板，面向高频使用者，默认只保留最常用操作
- [settings.html](/D:/TaoAtom/settings.html)
  二级窗口，承载高级能力和诊断项
- [app.js](/D:/TaoAtom/app.js)
  前端主逻辑、状态管理、AE bridge 调用、Agent 工作流、双窗口同步
- [CSXS/manifest.xml](/D:/TaoAtom/CSXS/manifest.xml)
  CEP 清单，当前已声明 `Panel + Modeless` 双入口

## 当前能力

- 本地聊天式任务输入
- `Codex / Claude / OpenCode` 模型切换
- 本地会话切换与持久化
- 助手输出与工具调用的小卡片折叠显示
- 独立设置窗打开与 section 跳转
- 检测本地 `Codex / Claude / OpenCode / Node`
- 初始化 AE Bridge
- 项目概览、图层、表达式、属性树、关键帧、项目搜索
- 执行 ExtendScript
- 创建检查点与回退检查点
- 预览帧与执行后验证
- 技能库保存 / 读取 / 复用
- 项目脑图保存 / 读取
- 会话附件打包
- 本地 Agent 自动闭环

## UI 设计原则

V5.0 不再走“把所有能力都摊在主面板”的做法，而是按 AE 插件的使用习惯收敛：

- 主面板尽量薄
- 高频操作前置
- 低频设置后置
- 工具细节默认折叠
- 视觉方向使用 `icon.png` 和 `#FF3C78`

主面板适合长期挂在 AE 里；设置窗适合需要时再打开，不抢主操作区。

## 使用方式

1. 把扩展安装到 CEP 扩展目录。
2. 在 After Effects 里打开 `窗口 -> 扩展（旧版） -> TaoAtom`。
3. 首次使用建议先点设置，进入“运行时”页检测本地工具。
4. 初始化 AE Bridge。
5. 在主面板输入任务，选择模型和会话后直接发送。
6. 如需脚本控制、项目检查、技能包、项目脑图，统一在设置窗里操作。

详细安装说明见：

- [INSTALL.md](/D:/TaoAtom/INSTALL.md)

## 直接复用的宿主模块

以下模块直接复用原版宿主能力，不重写已经稳定的 AE 侧逻辑：

- `CSInterface.js`
- `polyfills.js`
- `jsx/Main.jsx`
- `jsx/Checkpoints.jsx`
- `jsx/JSON.jsx`
- `jsx/Logger.jsx`
- `jsx/ModalBridge.jsx`
- `jsx/Polyfills.jsx`
- `jsx/Fonts.jsx`
- `jsx/AEKnowledgeExtractorV2.jsx`
- `jsx/vendor/json2.js`

## 目录补充

- [jsx](/D:/TaoAtom/jsx)
  AE 侧 JSX 工具与桥接逻辑
- [prompts](/D:/TaoAtom/prompts)
  不同模型的系统提示模板
- [fonts](/D:/TaoAtom/fonts)
  当前 UI 使用的本地字体

## 当前状态

这不是一个“只会生成脚本框”的最小演示版了，已经进入可落地的工作面板阶段。

但它仍然是持续迭代中的本地插件，当前更重视：

- AE 内工作流顺手
- 本地模型闭环稳定
- 视觉验证能跑通
- 结构清晰，便于继续打磨 UI

如果你现在看到 README 和界面不一致，以代码和面板行为为准；README 会随着分支继续收敛。

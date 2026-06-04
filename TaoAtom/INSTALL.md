# TaoAtom 安装说明

## 推荐安装路径

优先使用当前 Windows 用户目录：

```text
C:\Users\Tao\AppData\Roaming\Adobe\CEP\extensions\com.taoatom.extension
```

这样做的原因很直接：

- 不需要管理员权限
- 便于频繁覆盖同步
- 更适合本地开发和验收

系统级目录也能用，但不建议作为开发时的首选：

```text
C:\Program Files (x86)\Common Files\Adobe\CEP\extensions
```

## 当前安装方式

当前项目源码目录是：

```text
D:\TaoAtom
```

如果你在本机同步验收，建议直接把整个项目复制到：

```text
C:\Users\Tao\AppData\Roaming\Adobe\CEP\extensions\com.taoatom.extension
```

需要包含这些关键文件：

- `CSXS/manifest.xml`
- `index.html`
- `settings.html`
- `app.js`
- `icon.png`
- `jsx/`
- `prompts/`
- `fonts/`

## 打开方式

安装后，在 After Effects 中打开：

```text
窗口 -> 扩展（旧版） -> TaoAtom
```

说明：

- 主入口是 `TaoAtom` 主面板
- 二级设置窗由主面板里的“设置”按钮拉起

## 如果扩展不显示

CEP 开发环境通常需要开启 `PlayerDebugMode`。

常见注册表项：

```text
Windows Registry Editor Version 5.00

[HKEY_CURRENT_USER\Software\Adobe\CSXS.11]
"PlayerDebugMode"="1"
```

如果你的 AE 对应别的 `CSXS.xx`，把 `11` 改成实际版本。

## V5.0 验收建议

建议按这个顺序验收：

1. 打开主面板，确认能看到中文界面
2. 检查主面板只保留聊天、模型切换、会话切换、实时卡片流
3. 点击“设置”，确认能打开独立二级窗口
4. 在设置页点击“检测 Codex / Claude / OpenCode / Node”
5. 点击“初始化 AE Bridge”
6. 验证“项目概览 / 当前合成图层 / 表达式 / 属性树 / 关键帧 / 搜索项目”
7. 输入简单任务，测试主面板聊天流和卡片折叠
8. 运行脚本并检查检查点、预览帧、会话切换是否正常

## 当前依赖说明

本地自动工作流依赖这些运行环境：

- `Codex`
- `Claude`
- `OpenCode`
- `Node`（部分链路需要）

插件内部已经提供“本地工具检测”，可以直接在设置窗里看结果，不用手动猜。

## 备注

如果你更新了源码但 AE 里没变化，优先做这两件事：

1. 确认文件已经覆盖到 CEP 扩展目录
2. 完整重启 After Effects

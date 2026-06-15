# V7.2.5 AE Lightweight Routing Guard

Date: 2026-06-15

## Goal

Prevent ordinary AE requests from being misclassified as lightweight chat.

If the user mentions selected layers, missing footage/assets, masks, mattes, parenting, text layers, shapes, keyframes, effects, preview, render queue, checkpoints, or project/composition/layer concepts, the message should enter the full runtime + MCP flow.

## Changes

- Added explicit AE keyword coverage to `taskLooksAeSpecific()`.
- Added explicit mutation keyword coverage to `taskLooksAeMutation()`.
- Kept the existing regex fallbacks.
- Used Unicode escape literals for Chinese keywords where possible to avoid source encoding drift.

## Covered Natural-Language Examples

These should use full Agent/MCP mode:

- `帮我检查这个项目素材缺失`
- `把选中的三个图层加一点弹性入场`
- `把这个合成做成科技感开场`
- `帮我看看蒙版和父子级有没有问题`
- `当前时间线里有哪些关键帧和表达式`
- `给文本图层加一个更醒目的标题样式`

This can remain lightweight chat:

- `hello how are you`
- `解释一下你能做什么，不需要读取 AE`

## Automated Verification

- `node --check TaoAtom\app.js` passed.
- Installed CEP `app.js` syntax check passed.
- Static search in installed CEP `app.js` confirms `aeKeywords` and `mutationKeywords` are present.

## Manual AE Validation Path

1. Reload TaoAtom in AE.
2. Send: `帮我检查这个项目素材缺失`
3. Expected: runtime starts MCP flow; status/log should not say lightweight chat mode.
4. Send: `把选中的三个图层加一点弹性入场，然后预览给我看`
5. Expected: full Agent/MCP flow, `initialize_session` first, then inspection/edit/preview evidence.
6. Send: `hello how are you`
7. Expected: lightweight chat is allowed because it is not an AE task.

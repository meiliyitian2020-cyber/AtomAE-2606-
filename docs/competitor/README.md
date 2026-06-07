# Competitor Analysis Index

Source package:

`C:\Users\theo.liu\Documents\TaoAtom\Atom-v3.3.2-windows-x64`

Documents:

| File | Use |
| --- | --- |
| `ATOM_3_3_2_DEEP_DIVE.md` | Full architecture teardown: CEP, runtime, prompt, MCP, JSX, preview, checkpoints, custom panels, skills, image/audio. |
| `ATOM_3_3_2_MCP_TOOLS_MATRIX.md` | Practical build matrix for Agent tools and AE host modules. |
| `ATOM_3_3_2_COMMERCIAL_EXCLUSION.md` | Commercial/auth/trial/payment/license/seat chain documented only as forbidden implementation scope. |
| `..\TAOATOM_AGENT_REBUILD_GUIDE.md` | TaoAtom target rebuild roadmap derived from this teardown. |
| `..\TAOATOM_CURRENT_GAP_AUDIT.md` | Current TaoAtom gap audit and first refactor record. |

Product conclusion:

Atom v3.3.2 is an AE Agent platform, not a button tool panel. Its core is:

```text
Chat UI -> bundled runtime -> local MCP server -> AE JSX tools -> checkpoint/preview evidence -> chat response
```

TaoAtom should reproduce the non-commercial Agent platform shape:

- small chat-first panel
- real Codex/Claude/OpenCode runtime chain
- prompt wrapper that teaches AE workflow
- MCP tool calls for inspect/mutate/preview/checkpoint
- visible tool logs and preview evidence
- explicit checkpoint rollback controls

TaoAtom should not reproduce:

- account login
- OTP
- trial
- purchase/unlock UI
- license key
- entitlement
- seat/machine enforcement
- any commercial route gate

# Atom v3.3.2 Commercial/Auth/Payment Exclusion Map

> Source: `assets\main-6rclyLoP.js`, `assets\settings-Dt7oK2Ep.js`
> Purpose: document the commercial chain so TaoAtom can explicitly exclude it.

## 1. Hard Rule

TaoAtom must not reference, reuse, rewrite, port, obfuscate, bypass, emulate, or implement any of the following competitor logic:

- login/account/session
- OTP
- license key
- entitlement
- seat/machine registration
- trial start/expiry
- purchase/unlock/plan
- commercial route gating
- encrypted trial/license storage
- remote claim/check/redeem/seat endpoints

This document is for exclusion and risk tracking only.

## 2. Commercial Terms Found

Commercial logic is present in both main and settings bundles. Search terms found include:

- `trial`
- `license`
- `entitlement`
- `seat`
- `auth`
- `otp`
- `login`
- `logout`
- `subscription`
- `plan`
- `stripe`
- `account`

The main panel uses commercial state to decide whether the user sees welcome, trial reminder, trial expired, chat, or connector views.

## 3. Remote Services Found

Observed endpoint roles:

| Endpoint family | Role |
| --- | --- |
| `api.davey.design/v1` | Appwrite/API endpoint for account/session backend. |
| `otp.davey.design` | OTP start/verify broker. |
| `claim.davey.design` | Claim entitlement. |
| `check.davey.design` | Check entitlement/access. |
| `redeem.davey.design` | Redeem license key. |
| `seats.davey.design` | Seat/machine registration and usage. |
| release manifest URL | App update checks. |

Do not copy exact secrets, tokens, product ids, hashes, or endpoint logic into TaoAtom.

## 4. Local Storage Keys Found

Observed storage concepts:

| Key family | Role |
| --- | --- |
| `authClient:session` | Local auth session. |
| `authClient:entitlement` | Local entitlement cache. |
| `authClient:licenseKey` | Local license key cache. |
| `authClient.session.shared` | Shared session state. |
| `authClient.entitlement.shared` | Shared entitlement state. |
| `authClient.licenseKey.shared` | Shared license key state. |
| `machineId` | Machine/seat identity. |
| `ATOM_TRIAL::*` | Trial start/debug state. |
| `atom_trial.dat` | Encrypted trial file. |

TaoAtom must not create equivalent commercial keys.

## 5. Account/Auth Client Chain

Observed shape:

```text
settings/main startup
  -> restore session from local/shared storage
  -> restore entitlement from local/shared storage
  -> restore license key
  -> generate/read machine id
  -> refreshAccess(force/registerMachine)
      -> if license key: redeem key
      -> if session: claim entitlement
      -> optionally register machine/seat
      -> update entitlement/license/seat state
  -> route UI to welcome/trial/chat/expired/connector
```

Why competitor does this:

- It sells/unlocks the product.
- It enforces account or license-key access.
- It limits seats by machine id.
- It changes app UI based on paid/trial state.

TaoAtom decision:

- Remove this entire layer.
- Runtime availability must depend only on local runtime/config state, not paid/unpaid entitlement.

## 6. OTP Chain

Observed shape:

```text
email input
  -> otp/start
  -> code input
  -> otp/verify
  -> session object
  -> entitlement claim
```

TaoAtom decision:

- Do not implement OTP.
- Do not include account sign-in UI.

## 7. License Key Chain

Observed behavior:

- Formats license keys as four groups.
- Stores license key locally/shared.
- Redeems through remote service.
- Handles not found and seat limit states.
- Updates entitlement on success.

TaoAtom decision:

- No license key input.
- No license redemption.
- No entitlement object.

## 8. Seat/Machine Chain

Observed behavior:

- Generates or restores machine id.
- Persists machine id in file/localStorage.
- Registers machine against user/license.
- Tracks `seatsAllowed`, `seatsUsed`, `seatMachines`.
- Blocks or marks seat-limit state.

TaoAtom decision:

- No seat enforcement.
- No machine-bound licensing.
- Machine id may only exist if independently needed for non-commercial diagnostics; currently avoid it.

## 9. Trial Chain

Observed behavior:

- Uses `atom_trial.dat`.
- Uses localStorage trial keys.
- Uses host/application salt.
- Uses PBKDF2 and AES-GCM.
- Calculates trial active/expired state.
- Routes UI to trial reminder or trial expired pages.

TaoAtom decision:

- No trial state.
- No encrypted trial file.
- No trial reminder/expired UI.
- No "continue trial" or "start trial".

## 10. Purchase/Unlock UI

Observed UI texts/behaviors:

- Trial expired views.
- Purchase/unlock buttons.
- Already purchased/sign-in buttons.
- Team license key route.
- One-time purchase messaging.
- Account/plan sections.

TaoAtom decision:

- Remove these views.
- Do not preserve purchase text, price text, product links, account sections, or plan badges.

## 11. What Can Survive After Removing Commercial Logic

Allowed non-commercial replacements:

| Competitor commercial-adjacent area | TaoAtom replacement |
| --- | --- |
| Runtime auth status | Runtime health: installed, executable, provider configured, model list available. |
| Account settings | Runtime/model/API-key settings only. |
| Trial/paid route guard | No route guard; show chat by default once panel loads. |
| Seat error | Runtime/config error only. |
| Purchase CTA | None. |
| License key field | None. |
| Entitlement refresh | Runtime/provider health refresh. |

## 12. Development Checklist

Before merging any feature inspired by Atom v3.3.2, verify:

- No `trial`, `license`, `entitlement`, `seat`, `payment`, `checkout`, `subscription`, `otp`, `redeem`, `claim`, or `authClient` implementation was added.
- No commercial endpoint URLs were added.
- No local encrypted trial/license storage was added.
- No UI route is gated by paid state.
- No Agent runtime is blocked by TaoAtom account/commercial state.
- No copied token/hash/product id appears in source.

## 13. Commercial Logic Removal Guide

When comparing a competitor feature, classify it first:

| Feature part | Classification | TaoAtom action |
| --- | --- | --- |
| Runtime executable detection | Non-commercial | Keep/recreate. |
| Runtime account status for Codex/Claude/OpenCode provider itself | Provider health | May report as provider setup, not TaoAtom licensing. |
| Atom account login | Commercial | Exclude. |
| Trial days remaining | Commercial | Exclude. |
| Paid/unpaid app route | Commercial | Exclude. |
| Seat/machine id for license | Commercial | Exclude. |
| API key encryption for user-provided generation/transcription keys | Security setting | Allowed if not tied to licensing. |
| Trial/license encryption | Commercial | Exclude. |
| Purchase buttons or links | Commercial | Exclude. |
| Checkpoint/preview/tools hidden behind entitlement | Commercial gate | Remove gate, keep tool if non-commercial. |

## 14. Commercial Chain Coupling Points

The competitor mixes commercial state into normal product startup. The coupling points are:

1. App initialization restores auth and trial state.
2. Auth/trial/entitlement route chooses view: welcome, trial expired, trial reminder, chat, connector.
3. Purchase and sign-in UI can replace the chat surface.
4. Access refresh can run on focus/mouseenter.
5. Account state can drive top-level badges and settings sections.
6. Commercial errors can look like runtime errors.

TaoAtom removal requirement:

- Chat should be the default primary view.
- Runtime failures should describe local runtime/provider setup only.
- Settings should not contain account, plan, purchase, trial, license, or seat sections.

## 15. Safe Replacement Architecture

Use this replacement map:

```text
competitor auth route
  -> TaoAtom boot route: chat by default

competitor entitlement refresh
  -> TaoAtom runtime health refresh

competitor trial expired screen
  -> TaoAtom runtime/setup empty state

competitor license key settings
  -> no replacement

competitor account plan settings
  -> no replacement

competitor seat machine id
  -> no replacement
```

## 16. Red Flags During Future Refactor

Stop and remove if any code introduces:

- `trialStore`
- `authorizedStore`
- `entitlement`
- `licenseKey`
- `seatLimit`
- `machineId` for access
- `purchase`
- `unlock`
- `start trial`
- `already purchased`
- `paid`
- `planName`
- remote claim/check/redeem/seat calls

Allowed terms only in documentation:

- The words above may appear in this exclusion document or audit notes.
- They should not appear in TaoAtom runtime implementation except as explicit "forbidden scan" checks.

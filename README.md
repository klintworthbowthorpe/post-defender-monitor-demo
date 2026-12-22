# Post-Defender Self-Hosted Monitoring Starter Kit

> **Fixed-Scope Migration Offer**: **$1,500–$5,000 USDC** (optional retainer **$500–$1,500/mo**) · **48h–5 day self-hosted delivery** · **USDC multisig settlement** · Zero key custody, zero SaaS lock-in.
> Contact: [klintworthbowthorpe.xyz](https://klintworthbowthorpe.xyz) · `hello@klintworthbowthorpe.cv`

OpenZeppelin Defender SaaS permanently retired on **July 1, 2026** (formerly $500/mo on the Team tier). This lightweight, zero-dependency starter kit shows the concrete self-hosted replacement stack built on:

- **OpenZeppelin Monitor** (official open-source JSON config schema verified against `OpenZeppelin/openzeppelin-monitor`)
- **Ponder** historical indexer migration template (replacing legacy Sentinels / high-cost Subgraphs)
- **Foundry** invariant checklist mapped 1:1 to on-chain alert monitors

## What's Inside

- `config/networks/` — `ethereum_mainnet.json`, `base.json` (with `recovery_config` block catch-up)
- `config/monitors/` — 4 high-priority monitor templates (using zero-address placeholders):
  - `treasury_large_outflow.json` (ERC-20 `Transfer` outflow threshold, e.g. `>= 50,000 USDC`)
  - `role_privilege_change.json` (`RoleGranted` / `RoleRevoked` / `OwnershipTransferred` / `Paused`)
  - `proxy_upgrade.json` (ERC-1967 `Upgraded` / `AdminChanged`)
  - `governance_proposal.json` (OZ Governor `ProposalCreated` / `ProposalQueued` / `ProposalExecuted` + Timelock `CallScheduled` / `CallExecuted`)
- `config/triggers/alert_channels.json` — Slack, Discord, Telegram, and HMAC Webhook templates (**env-only secrets**, zero plaintext keys)
- `alert-schema.json` — Normalized incident alert JSON Schema for SIEM / PagerDuty / TG alerting bots
- `ponder-starter/` — Minimal Ponder config template and 5-step migration checklist
- `foundry-invariants/INVARIANTS_CHECKLIST.md` — 5 core invariant categories mapped to monitor rules
- `scripts/validate-demo.mjs` — Zero-dependency validator (checks required fields, cross-references, secret safety, and simulates 3 normalized alerts)

## Quick Validation (Zero Dependencies)

```bash
npm test
```

Validates `2 networks, 4 triggers, 4 monitors, 3 simulated alerts`.

## Production Deployment Steps

1. Clone `OpenZeppelin/openzeppelin-monitor` (or pull `openzeppelin/openzeppelin-monitor:latest`).
2. Copy `config/` into your deployment directory and replace placeholder `0x000...000` addresses and ABIs (`contract_spec`).
3. Populate your `.env` matching the variable names declared in `config/triggers/alert_channels.json` (**never commit real webhook URLs or bot tokens**).
4. Verify your deployed `openzeppelin-monitor` version's secret `type` enum (`"environment"` / `"HashicorpCloudVault"`).
5. Run `docker compose up -d` and trigger a testnet simulation to verify end-to-end alert delivery.

## Notes

- Config schemas are verified against `OpenZeppelin/openzeppelin-monitor` `examples/config/` (2026-12-22).
- This repository is a read-only reference starter kit; live chain monitoring requires substituting your own RPC URLs, contract addresses, and webhook secrets.

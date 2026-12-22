# Ponder Indexer Migration Checklist (Replacing Defender Sentinels / Subgraphs)

For protocols needing rolling cross-block metrics, % TVL outflow alerts, or historical audit queries beyond raw log watching.

## 5-Step Onboarding
1. **Historical window**: Identify core contracts (Vault / Treasury / Timelock / Proxy), `startBlock`, and primary/backup RPCs.
2. **Tables (Postgres / SQLite)**: `outflow_events`, `role_changes`, `hourly_tvl_snapshots`.
3. **Replay & reconcile**: Replay the last 30 days and cross-check totals against Dune/Etherscan with 0 drift.
4. **Derived alerts**: Compute `24h net outflow > 5% TVL` and `single-block sharePrice drop > 0.5%`, emitting to `alert-schema.json` webhooks.
5. **Cutover & monitoring**: Scrape Prometheus `/metrics` and alert on indexing lag > 10 blocks.

# Foundry Invariant Suite Checklist (Post-Defender Migration Add-on)

After Defender SaaS retired, teams often lack both runtime alerting and pre-merge regression guardrails. This checklist defines the minimal invariant suite included in fixed-scope migrations ($2.5k–$5k USDC).

## 5 Core Invariant Categories
1. **Solvency**: `contract.balance >= sum(userClaims) + protocolFees` (or ERC-4626 `totalAssets() >= previewRedeem(totalSupply())` within <= 1 wei rounding).
2. **Share Price Monotonicity**: Non-loss/non-liquidation deposit/withdraw/transfer paths cannot depress `assetsPerShare`.
3. **Role Integrity**: `DEFAULT_ADMIN_ROLE` / `UPGRADER_ROLE` can only belong to the approved multisig or Timelock; arbitrary callers cannot self-grant.
4. **Pause Gate**: When `paused() == true`, all sensitive outflows, mints, and upgrades must revert.
5. **Upgrade & Parameter Bounds**: Implementation addresses can only change via delayed Timelock/multisig; fee/cap bounds cannot be exceeded.

## Acceptance Criteria
- `forge test --match-contract InvariantSuite` passes (`runs = 256`, `depth = 32`).
- 1:1 mapping to OpenZeppelin Monitor rules: every value-losing invariant maps to an on-chain alert monitor.
- Includes CI YAML snippet and documented exemptions.

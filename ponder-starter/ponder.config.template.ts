// Minimal Ponder migration template (replaces Defender Sentinel historic queries / high-cost subgraphs).
// Copy into a dedicated Ponder project (`npm create ponder@latest`) when onboarding a client.

export const PONDER_TEMPLATE_CONFIG = {
  networks: {
    mainnet: {
      chainId: 1,
      rpcEnvVar: "ETH_MAINNET_RPC_URL",
    },
    base: {
      chainId: 8453,
      rpcEnvVar: "BASE_MAINNET_RPC_URL",
    },
  },
  contracts: {
    ProtocolVault: {
      network: "base",
      addressEnvVar: "PROTOCOL_VAULT_ADDRESS",
      startBlockEnvVar: "PROTOCOL_VAULT_START_BLOCK",
      eventsToIndex: [
        "Transfer(address,address,uint256)",
        "Deposit(address,address,uint256,uint256)",
        "Withdraw(address,address,address,uint256,uint256)",
        "RoleGranted(bytes32,address,address)",
        "Upgraded(address)",
      ],
    },
  },
  derivedAlerts: [
    "rolling_24h_outflow_exceeds_pct_tvl",
    "share_price_drop_gt_50bps_single_block",
    "unexpected_admin_or_implementation_change",
  ],
} as const;

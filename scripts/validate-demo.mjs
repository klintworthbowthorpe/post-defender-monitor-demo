import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const base = join(root, "..");

function loadJson(rel) {
  return JSON.parse(readFileSync(join(base, rel), "utf8"));
}

const errors = [];
const warnings = [];
function assert(cond, msg) {
  if (!cond) errors.push(msg);
}

// 1. Validate networks
const networkDir = join(base, "config/networks");
const networks = new Set();
for (const file of readdirSync(networkDir).filter((f) => f.endsWith(".json"))) {
  const rel = `config/networks/${file}`;
  const net = loadJson(rel);
  for (const key of ["network_type", "slug", "name", "rpc_urls", "chain_id", "block_time_ms", "confirmation_blocks", "cron_schedule", "max_past_blocks", "recovery_config"]) {
    assert(key in net, `${rel}: missing required key "${key}"`);
  }
  assert(Array.isArray(net.rpc_urls) && net.rpc_urls.length > 0, `${rel}: rpc_urls must be non-empty array`);
  for (const rpc of net.rpc_urls) {
    assert(
      rpc?.url?.type && ["plain", "environment", "HashicorpCloudVault"].includes(rpc.url.type),
      `${rel}: invalid rpc_urls url.type "${rpc?.url?.type}"`
    );
  }
  assert(net.slug, `${rel}: empty slug`);
  networks.add(net.slug);
}

// 2. Validate triggers & secret hygiene
const triggerFile = "config/triggers/alert_channels.json";
const triggersObj = loadJson(triggerFile);
const triggerIds = new Set(Object.keys(triggersObj));
const validTriggerTypes = new Set(["slack", "discord", "telegram", "webhook", "email", "script"]);
const validSecretTypes = new Set(["plain", "environment", "HashicorpCloudVault"]);

for (const [id, t] of Object.entries(triggersObj)) {
  assert(t.name && t.trigger_type && t.config, `${triggerFile}[${id}]: missing name/trigger_type/config`);
  assert(validTriggerTypes.has(t.trigger_type), `${triggerFile}[${id}]: invalid trigger_type "${t.trigger_type}"`);
  assert(t.config.message?.title && t.config.message?.body, `${triggerFile}[${id}]: missing message.title/body`);
  for (const [k, v] of Object.entries(t.config)) {
    if (v && typeof v === "object" && "type" in v && "value" in v) {
      assert(validSecretTypes.has(v.type), `${triggerFile}[${id}].${k}: invalid secret type "${v.type}"`);
      if (v.type === "plain" && /hooks\.slack|discord\.com\/api\/webhooks|bot\d+:/i.test(String(v.value))) {
        errors.push(`${triggerFile}[${id}].${k}: looks like a hardcoded live secret`);
      }
    }
  }
}

// 3. Validate monitors & cross-references
const monitorDir = join(base, "config/monitors");
const monitors = [];
for (const file of readdirSync(monitorDir).filter((f) => f.endsWith(".json"))) {
  const rel = `config/monitors/${file}`;
  const mon = loadJson(rel);
  for (const key of ["name", "paused", "networks", "addresses", "match_conditions", "trigger_conditions", "triggers"]) {
    assert(key in mon, `${rel}: missing required key "${key}"`);
  }
  assert(Array.isArray(mon.networks) && mon.networks.length > 0, `${rel}: networks must be non-empty`);
  for (const slug of mon.networks) {
    assert(networks.has(slug), `${rel}: unknown network slug "${slug}"`);
  }
  assert(Array.isArray(mon.triggers) && mon.triggers.length > 0, `${rel}: triggers must be non-empty`);
  for (const trig of mon.triggers) {
    assert(triggerIds.has(trig), `${rel}: unknown trigger id "${trig}"`);
  }
  for (const addr of mon.addresses) {
    assert(/^0x[a-fA-F0-9]{40}$/.test(addr.address), `${rel}: invalid EVM address "${addr.address}"`);
    if (addr.address === "0x0000000000000000000000000000000000000000") {
      warnings.push(`${rel}: placeholder zero address (replace with client contract before production)`);
    }
    assert(Array.isArray(addr.contract_spec) && addr.contract_spec.length > 0, `${rel}: empty contract_spec`);
  }
  monitors.push(mon);
}

// 4. Validate alert-schema.json & simulate three normalized incident payloads
const schema = loadJson("alert-schema.json");
assert(schema.$schema && Array.isArray(schema.required), "alert-schema.json: invalid schema");

function validatePayload(payload) {
  for (const key of schema.required) {
    if (!(key in payload)) return `missing required field "${key}"`;
  }
  if (payload.schema_version !== "1.0") return "bad schema_version";
  if (!/^0x[a-fA-F0-9]{64}$/.test(payload.tx_hash)) return "bad tx_hash";
  if (!/^0x[a-fA-F0-9]{40}$/.test(payload.contract_address)) return "bad contract_address";
  if (!schema.properties.severity.enum.includes(payload.severity)) return "bad severity";
  if (!schema.properties.category.enum.includes(payload.category)) return "bad category";
  if (!payload.evidence?.event_signature || !payload.evidence?.explorer_url?.startsWith("https://")) {
    return "bad evidence";
  }
  return null;
}

const simulatedEvents = [
  {
    schema_version: "1.0",
    alert_id: "sim-treasury-20261222-001",
    severity: "high",
    category: "treasury_outflow",
    chain_id: 8453,
    network: "base",
    block_number: 24000123,
    tx_hash: "0x" + "a".repeat(64),
    contract_address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
    monitor_name: "Treasury Large Outflow (USDC)",
    detected_at: "2026-12-22T08:00:00Z",
    summary: "Simulated 75,000 USDC outflow from treasury multisig on Base.",
    evidence: {
      event_signature: "Transfer(address,address,uint256)",
      args: { from: "0x" + "1".repeat(40), to: "0x" + "2".repeat(40), value: "75000000000" },
      explorer_url: "https://basescan.org/tx/0x" + "a".repeat(64),
      suggested_runbook: "Verify Safe execution hash; pause withdrawals if unauthorized.",
    },
  },
  {
    schema_version: "1.0",
    alert_id: "sim-upgrade-20261222-002",
    severity: "critical",
    category: "proxy_upgrade",
    chain_id: 1,
    network: "ethereum_mainnet",
    block_number: 21500000,
    tx_hash: "0x" + "b".repeat(64),
    contract_address: "0x" + "3".repeat(40),
    monitor_name: "ERC-1967 Proxy Upgrade Watch",
    detected_at: "2026-12-22T08:01:00Z",
    summary: "Simulated ERC-1967 implementation upgrade on Ethereum Mainnet.",
    evidence: {
      event_signature: "Upgraded(address)",
      args: { implementation: "0x" + "4".repeat(40) },
      explorer_url: "https://etherscan.io/tx/0x" + "b".repeat(64),
      suggested_runbook: "Compare new bytecode against audited release and Timelock queue.",
    },
  },
  {
    schema_version: "1.0",
    alert_id: "sim-governance-20261222-003",
    severity: "medium",
    category: "governance_execution",
    chain_id: 1,
    network: "ethereum_mainnet",
    block_number: 21500042,
    tx_hash: "0x" + "c".repeat(64),
    contract_address: "0x" + "5".repeat(40),
    monitor_name: "Governance Proposal & Timelock Execution",
    detected_at: "2026-12-22T08:02:00Z",
    summary: "Simulated Governor ProposalQueued event awaiting Timelock delay.",
    evidence: {
      event_signature: "ProposalQueued(uint256,uint256)",
      args: { proposalId: "42", etaSeconds: "1766563200" },
      explorer_url: "https://etherscan.io/tx/0x" + "c".repeat(64),
      suggested_runbook: "Verify calldata diff against forum-approved proposal before etaSeconds.",
    },
  },
];

for (const ev of simulatedEvents) {
  const err = validatePayload(ev);
  assert(err === null, `simulated payload ${ev.alert_id}: ${err}`);
}

console.log(`Validated: ${networks.size} networks, ${triggerIds.size} triggers, ${monitors.length} monitors, ${simulatedEvents.length} simulated alerts.`);
for (const w of warnings) console.log(`WARN: ${w}`);
if (errors.length > 0) {
  for (const e of errors) console.error(`FAIL: ${e}`);
  process.exit(1);
}
console.log("PASS: all Post-Defender migration configs & alert payloads are valid.");

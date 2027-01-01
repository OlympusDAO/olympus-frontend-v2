export interface MellowVaultDefinition {
  id: "musdep" | "rusdg";
  name: string;
  symbol: string;
  chainId: number;
  address: string;
  shareTokenAddress: string;
  indexerBlockchain: string;
  shareTokenLabels: readonly string[];
  redemptionLabels: readonly string[];
}

export const MELLOW_VAULTS: readonly MellowVaultDefinition[] = [
  {
    id: "musdep",
    name: "Mellow USDe+",
    symbol: "MUSDep",
    chainId: 1,
    address: "0xbedb021e7FCb96e6EBD5db436aC2e5d69D3BDB0C",
    shareTokenAddress: "0x31430a47071859cb1a9721166a41ec7588eae7f6",
    indexerBlockchain: "Ethereum",
    shareTokenLabels: ["mellow usde+ (musdep)"],
    redemptionLabels: [
      "musdep - pending redemption",
      "usde - mellow redemption claim",
      "usde - mellow claimable redemption",
    ],
  },
  {
    id: "rusdg",
    name: "Mellow USDG Yield Vault",
    symbol: "rUSDG",
    chainId: 4663,
    address: "0xCe939C136cFfd80747e61f45F17EFdcd4D4abD3B",
    shareTokenAddress: "0xf04c58853d54f2445989108c29087f1a61c034cb",
    indexerBlockchain: "Robinhood",
    shareTokenLabels: ["rusdg", "usdg yield vault (rusdg)", "mellow usdg yield vault (rusdg)"],
    redemptionLabels: [
      "rusdg - pending redemption",
      "usdg - mellow redemption claim",
      "usdg - mellow claimable redemption",
    ],
  },
];

export type MellowVaultId = MellowVaultDefinition["id"];
export type MellowVaultHoldings = Record<MellowVaultId, number>;

export interface MellowVaultRate {
  apy: number;
  observedAt: number;
  windowSeconds: number;
  methodology: "mellow_reported_apy";
  source: "Mellow Finance";
}

export type MellowVaultRates = Partial<Record<MellowVaultId, MellowVaultRate>>;

const FRESHNESS_SECONDS = 24 * 60 * 60;
const MELLOW_API_URL = "https://api.mellow.finance/v1/vaults";

export function normalizeHoldingLabel(token: string): string {
  return token.trim().toLowerCase().replace(/\s+/g, " ");
}

/** Match only Treasury share holdings; redemption claims are not earning vault shares. */
export function getMellowVaultId(
  token: string,
  blockchain?: string,
  address?: string,
): MellowVaultId | undefined {
  const normalized = normalizeHoldingLabel(token);
  return MELLOW_VAULTS.find((vault) => {
    if (blockchain && vault.indexerBlockchain.toLowerCase() !== blockchain.toLowerCase())
      return false;
    if (address) return address.toLowerCase() === vault.shareTokenAddress.toLowerCase();
    return vault.shareTokenLabels.includes(normalized);
  })?.id;
}

export function getMellowVaultRate(
  payload: unknown,
  vaultId: MellowVaultId,
  nowSeconds = Date.now() / 1000,
): MellowVaultRate | undefined {
  if (!Array.isArray(payload)) return undefined;
  const vault = MELLOW_VAULTS.find((item) => item.id === vaultId);
  if (!vault) return undefined;

  const record = payload.find(
    (item) =>
      item &&
      typeof item === "object" &&
      (item as { chain_id?: unknown }).chain_id === vault.chainId &&
      typeof (item as { address?: unknown }).address === "string" &&
      (item as { address: string }).address.toLowerCase() === vault.address.toLowerCase() &&
      (item as { type?: unknown }).type === "core-vault",
  ) as
    | {
        apr_breakdown?: Array<{
          id?: string;
          type?: string;
          apy?: number | null;
          updated_at?: number;
          time_range?: number;
        }>;
      }
    | undefined;
  const breakdown = record?.apr_breakdown?.find(
    (item) => item.id === "core-vault" && item.type === "yield",
  );
  if (
    !breakdown ||
    !Number.isFinite(breakdown.updated_at) ||
    !Number.isFinite(breakdown.apy) ||
    (breakdown.apy ?? -1) < 0 ||
    (breakdown.updated_at as number) > nowSeconds ||
    nowSeconds - (breakdown.updated_at as number) > FRESHNESS_SECONDS
  ) {
    return undefined;
  }
  return {
    apy: breakdown.apy as number,
    observedAt: breakdown.updated_at as number,
    windowSeconds: breakdown.time_range ?? 0,
    methodology: "mellow_reported_apy",
    source: "Mellow Finance",
  };
}

export async function fetchMellowVaultRates(
  fetcher: typeof fetch = fetch,
): Promise<MellowVaultRates> {
  try {
    const response = await fetcher(MELLOW_API_URL, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) return {};
    const payload: unknown = await response.json();
    const rates: MellowVaultRates = {};
    for (const vault of MELLOW_VAULTS) {
      const rate = getMellowVaultRate(payload, vault.id);
      if (rate) rates[vault.id] = rate;
    }
    return rates;
  } catch {
    return {};
  }
}

export function getMellowVaultHoldings(
  holdings: Array<{ token: string; blockchain: string; value: number; address?: string }>,
): MellowVaultHoldings {
  const result: MellowVaultHoldings = { musdep: 0, rusdg: 0 };
  for (const holding of holdings) {
    const vaultId = getMellowVaultId(holding.token, holding.blockchain, holding.address);
    if (vaultId) result[vaultId] += holding.value;
  }
  return result;
}

export function estimateWeeklyVaultRevenue(value: number, apyPercent: number): number {
  return (value * (apyPercent / 100)) / 52;
}

/** Backwards-compatible helper used by existing callers and tests. */
export function isMusdepHolding(token: string): boolean {
  return getMellowVaultId(token) === "musdep";
}

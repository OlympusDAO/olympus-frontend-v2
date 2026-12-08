import {
  type GetBondsMarkets200DataItem,
  type GetBondsPurchases200DataItem,
  getBondsMarkets,
  getBondsPurchases,
} from "@/generated/indexer";
import type { ChartPurchase } from "@/lib/bonds/chart-model";
import { isReserveBondOwner } from "@/lib/bonds/constants";
import { ContractName, getContractAddress } from "@/lib/contracts";
import { fetchAllPages } from "@/lib/indexer/paginate";
import { parseDecimal } from "@/lib/indexer/rows";
import { TokenName, getTokenAddress } from "@/lib/tokens";
import { mainnet } from "viem/chains";

/** Fields the indexer adds with the bond-purchase-prices change; absent until it deploys. */
export type IndexerBondPurchase = GetBondsPurchases200DataItem & {
  priceAfterInQuoteToken?: string | null;
  ohmSpotInQuoteToken?: string | null;
};

const lower = (a: string | undefined) => a?.toLowerCase();
const SDA = lower(getContractAddress(ContractName.BOND_FIXED_TERM_SDA, mainnet.id));
const TELLER = lower(getContractAddress(ContractName.BOND_FIXED_TERM_TELLER, mainnet.id));
const OHM = lower(getTokenAddress(TokenName.OHM, mainnet.id));

/** The API's max page; /bonds/markets has no cursor. */
const MARKETS_LIMIT = 1000;
const MARKET_IDS_PER_REQUEST = 200;

export const reserveBondKeys = {
  markets: ["reserve-bonds", "markets"] as const,
  purchases: (ids: string) => ["reserve-bonds", "purchases", ids] as const,
  pending: (address?: string) => ["reserve-bonds", "pending-expiries", lower(address)] as const,
};

/** Fixed-term OHM-payout markets opened by an allowlisted owner, newest first. */
export async function fetchReserveMarketRows(): Promise<GetBondsMarkets200DataItem[]> {
  const { data } = await getBondsMarkets({ order: "desc", limit: MARKETS_LIMIT });
  return data.filter(
    (m) =>
      lower(m.bondContract) === SDA && lower(m.payoutToken) === OHM && isReserveBondOwner(m.owner),
  );
}

export async function fetchReservePurchases(marketIds: string[]): Promise<IndexerBondPurchase[]> {
  if (marketIds.length === 0) return [];
  const chunks: string[][] = [];
  for (let i = 0; i < marketIds.length; i += MARKET_IDS_PER_REQUEST) {
    chunks.push(marketIds.slice(i, i + MARKET_IDS_PER_REQUEST));
  }
  const rows = (
    await Promise.all(
      chunks.map((chunk) =>
        fetchAllPages<IndexerBondPurchase>((cursor) =>
          getBondsPurchases({ marketIds: chunk.join(","), orderBy: "id", order: "asc", ...cursor }),
        ),
      ),
    )
  ).flat();
  // Market ids repeat across Bond Protocol deployments; keep the FixedTermTeller ones.
  return rows.filter((p) => lower(p.contract) === TELLER);
}

const optional = (v: string | null | undefined) =>
  v === undefined || v === null || v === "" ? undefined : parseDecimal(v);

export function toChartPurchase(p: IndexerBondPurchase): ChartPurchase {
  const paid = parseDecimal(p.amountInQuoteToken);
  const payout = parseDecimal(p.payoutInPayoutToken);
  return {
    timeSec: Math.round(Number(p.timestamp) / 1000),
    pricePaid: payout > 0 ? paid / payout : 0,
    priceAfter: optional(p.priceAfterInQuoteToken),
    spot: optional(p.ohmSpotInQuoteToken),
    payoutOhm: payout,
    paidQuote: paid,
    tx: p.transaction,
  };
}

export type LastReserveMarket = {
  id: bigint;
  closedSec: number;
  soldOhm: number;
  purchasedQuote: number;
  avgDiscount?: number;
  durationSec: number;
  soldOut: boolean;
};

export function summarizeLastMarket(
  row: GetBondsMarkets200DataItem,
  purchases: ChartPurchase[],
): LastReserveMarket {
  const sold = parseDecimal(row.soldInPayoutToken);
  const capacity = parseDecimal(row.capacityInPayoutToken);
  const created = Number(row.createdTimestamp) / 1000;
  const closed = Number(row.closedTimestamp) / 1000;
  const priced = purchases.filter((p) => p.spot !== undefined && p.spot > 0);
  const weight = priced.reduce((s, p) => s + p.payoutOhm, 0);
  const avgDiscount =
    weight > 0
      ? priced.reduce((s, p) => s + p.payoutOhm * (1 - p.pricePaid / (p.spot ?? 1)), 0) / weight
      : undefined;
  return {
    id: BigInt(row.marketId),
    closedSec: closed,
    soldOhm: sold,
    purchasedQuote: parseDecimal(row.purchasedInQuoteToken),
    avgDiscount,
    durationSec: closed - created,
    // Treat dust left below one-thousandth of capacity as sold out.
    soldOut: capacity > 0 && sold >= capacity * 0.999,
  };
}

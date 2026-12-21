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
// The indexer only covers mainnet (see hasBondIndexer).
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
      lower(m.bondContract) === SDA &&
      lower(m.payoutToken) === OHM &&
      isReserveBondOwner(m.owner, mainnet.id),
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

/** Sold out, allowing for dust below one-thousandth of capacity. */
function isSoldOut(capacity: number, sold: number): boolean {
  return capacity > 0 && sold >= capacity * 0.999;
}

/**
 * Sold and paid per the purchases. The indexer only fills the market row's totals on
 * MarketClosed, which a market that runs out of time (or drains without tripping the
 * debt breaker) never emits.
 */
function totals(row: GetBondsMarkets200DataItem, purchases: ChartPurchase[]) {
  return {
    sold: Math.max(
      parseDecimal(row.soldInPayoutToken),
      purchases.reduce((s, p) => s + p.payoutOhm, 0),
    ),
    paid: Math.max(
      parseDecimal(row.purchasedInQuoteToken),
      purchases.reduce((s, p) => s + p.paidQuote, 0),
    ),
  };
}

/** When the market stopped selling, or undefined while it's still running. */
export function marketEndedSec(
  row: GetBondsMarkets200DataItem,
  purchases: ChartPurchase[],
  nowSec: number,
): number | undefined {
  if (row.closedTimestamp) return Number(row.closedTimestamp) / 1000;
  const { sold } = totals(row, purchases);
  if (isSoldOut(parseDecimal(row.capacityInPayoutToken), sold) && purchases.length > 0) {
    return Math.max(...purchases.map((p) => p.timeSec));
  }
  const conclusionSec = (Number(row.createdTimestamp) + Number(row.durationMilliseconds)) / 1000;
  return conclusionSec <= nowSec ? conclusionSec : undefined;
}

export function summarizeLastMarket(
  row: GetBondsMarkets200DataItem,
  purchases: ChartPurchase[],
  endedSec: number,
): LastReserveMarket {
  const { sold, paid } = totals(row, purchases);
  const created = Number(row.createdTimestamp) / 1000;
  const priced = purchases.filter((p) => p.spot !== undefined && p.spot > 0);
  const weight = priced.reduce((s, p) => s + p.payoutOhm, 0);
  const avgDiscount =
    weight > 0
      ? priced.reduce((s, p) => s + p.payoutOhm * (1 - p.pricePaid / (p.spot ?? 1)), 0) / weight
      : undefined;
  return {
    id: BigInt(row.marketId),
    closedSec: endedSec,
    soldOhm: sold,
    purchasedQuote: paid,
    avgDiscount,
    durationSec: endedSec - created,
    soldOut: isSoldOut(parseDecimal(row.capacityInPayoutToken), sold),
  };
}

import { describe, expect, it } from "vitest";
import type { GetBondsMarkets200DataItem } from "@/generated/indexer";
import type { ChartPurchase } from "@/lib/bonds/chart-model";
import { summarizeLastMarket } from "../reserveBondIndexer";

const row = {
  marketId: "557",
  capacityInPayoutToken: "1500",
  soldInPayoutToken: "1500",
  purchasedInQuoteToken: "32180.4",
  createdTimestamp: String(Date.UTC(2026, 11, 8, 9) * 1),
  closedTimestamp: String(Date.UTC(2026, 11, 9, 3, 12) * 1),
} as GetBondsMarkets200DataItem;

const p = (paid: number, ohm: number, spot?: number): ChartPurchase => ({
  timeSec: 0,
  pricePaid: paid,
  spot,
  payoutOhm: ohm,
  paidQuote: paid * ohm,
  tx: "0x",
});

describe("summarizeLastMarket", () => {
  it("summarizes a sold-out market", () => {
    const s = summarizeLastMarket(row, [p(21, 100, 22), p(22, 300, 22.5)]);
    expect(s.id).toBe(557n);
    expect(s.soldOut).toBe(true);
    expect(s.soldOhm).toBe(1500);
    expect(s.purchasedQuote).toBe(32180.4);
    expect(s.closedSec).toBe(Date.UTC(2026, 11, 9, 3, 12) / 1000);
    expect(s.durationSec).toBe(18.2 * 3600);
    // payout-weighted: (100 × (1 − 21/22) + 300 × (1 − 22/22.5)) / 400
    expect(s.avgDiscount).toBeCloseTo((100 * (1 - 21 / 22) + 300 * (1 - 22 / 22.5)) / 400, 9);
  });

  it("has no average discount without spot, and isn't sold out when capacity is left", () => {
    const s = summarizeLastMarket({ ...row, soldInPayoutToken: "900" }, [p(21, 100)]);
    expect(s.avgDiscount).toBeUndefined();
    expect(s.soldOut).toBe(false);
  });
});

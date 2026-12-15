import { describe, expect, it } from "vitest";
import type { GetBondsMarkets200DataItem } from "@/generated/indexer";
import type { ChartPurchase } from "@/lib/bonds/chart-model";
import { marketEndedSec, summarizeLastMarket } from "../reserveBondIndexer";

const row = {
  marketId: "557",
  capacityInPayoutToken: "1500",
  soldInPayoutToken: "1500",
  purchasedInQuoteToken: "32180.4",
  createdTimestamp: String(Date.UTC(2026, 11, 8, 9) * 1),
  closedTimestamp: String(Date.UTC(2026, 11, 9, 3, 12) * 1),
} as GetBondsMarkets200DataItem;

const p = (paid: number, ohm: number, spot?: number, timeSec = 0): ChartPurchase => ({
  timeSec,
  pricePaid: paid,
  spot,
  payoutOhm: ohm,
  paidQuote: paid * ohm,
  tx: "0x",
});

describe("summarizeLastMarket", () => {
  it("summarizes a sold-out market", () => {
    const s = summarizeLastMarket(
      row,
      [p(21, 100, 22), p(22, 300, 22.5)],
      Date.UTC(2026, 11, 9, 3, 12) / 1000,
    );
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
    const s = summarizeLastMarket({ ...row, soldInPayoutToken: "900" }, [p(21, 100)], 0);
    expect(s.avgDiscount).toBeUndefined();
    expect(s.soldOut).toBe(false);
  });

  it("takes sold and paid from purchases when the indexer left them at 0", () => {
    // The indexer only fills these on MarketClosed, which a timed-out market never emits.
    const open = {
      ...row,
      soldInPayoutToken: "0",
      purchasedInQuoteToken: "0",
      closedTimestamp: undefined,
    };
    const s = summarizeLastMarket(open, [p(21, 100, 22), p(22, 300, 22.5)], 0);
    expect(s.soldOhm).toBe(400);
    expect(s.purchasedQuote).toBe(21 * 100 + 22 * 300);
  });
});

describe("marketEndedSec", () => {
  const created = Date.UTC(2026, 11, 8, 9) / 1000;
  const open = {
    ...row,
    soldInPayoutToken: "0",
    closedTimestamp: undefined,
    durationMilliseconds: String(26 * 3600 * 1000),
  } as GetBondsMarkets200DataItem;

  it("uses the close time when the market was closed", () => {
    expect(marketEndedSec(row, [], created + 3600)).toBe(Date.UTC(2026, 11, 9, 3, 12) / 1000);
  });

  it("ends a market at its conclusion when it ran out of time", () => {
    expect(marketEndedSec(open, [p(21, 100)], created + 27 * 3600)).toBe(created + 26 * 3600);
  });

  it("ends a sold-out market at its last purchase", () => {
    const last = created + 18 * 3600;
    const buys = [p(21, 1000, 22, created + 3600), p(22, 500, 22.5, last)];
    expect(marketEndedSec(open, buys, created + 20 * 3600)).toBe(last);
  });

  it("leaves a market that's still running alone", () => {
    expect(marketEndedSec(open, [p(21, 100)], created + 3600)).toBeUndefined();
  });
});

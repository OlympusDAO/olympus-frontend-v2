import type { BondChartInput, ChartPurchase } from "@/lib/bonds/chart-model";

const H = 3600;

/** The canvas sample market: opened at 22.40, five purchases, now 11h40m in. */
export function sampleInput(scenario: "live" | "premium" | "bare" = "live"): BondChartInput {
  const rows: [number, number, number, number, number, number][] = [
    [1.5, 22.22, 22.34, 132.4, 2941.93, 22.44],
    [3.2, 22.14, 22.29, 165.5, 3664.17, 22.41],
    [5.0, 22.07, 22.15, 88.3, 1948.78, 22.36],
    [7.4, 21.86, 22.02, 176.6, 3860.48, 22.3],
    [9.1, 21.83, 21.9, 77.2, 1685.28, scenario === "premium" ? 22.05 : 22.33],
  ];
  const purchases: ChartPurchase[] = rows.map(([t, paid, after, ohm, usde, spot], i) => ({
    timeSec: t * H,
    pricePaid: paid,
    priceAfter: scenario === "bare" ? undefined : after,
    spot: scenario === "bare" ? undefined : spot,
    payoutOhm: ohm,
    paidQuote: usde,
    tx: `0x${String(i + 1).padStart(64, "0")}`,
  }));
  const nowSec = 11.67 * H;
  const bondNow = 21.9 - 0.1206 * 2.57;
  return {
    openSec: 0,
    closeSec: 26 * H,
    nowSec,
    openPrice: 22.4,
    floor: 21.28,
    bondNow,
    bondNowUnclamped: bondNow,
    spotNow: scenario === "premium" ? 21.4 : scenario === "bare" ? undefined : 22.31,
    spotAtOpen: scenario === "bare" ? undefined : 22.4,
    purchases,
    // slope = price / remaining decay = 0.1206 per hour
    decay: { lastDecaySec: nowSec, lengthSec: (bondNow / 0.1206) * H },
    capacityOhm: 1500,
    currentDebtOhm: 1000,
  };
}

/** Sepolia market 1 as read on Dec 21 at 14:52 UTC: a week long, on the floor, nothing sold. */
export const WEEK_OPEN = Date.UTC(2026, 11, 21, 5, 54, 36) / 1000;
export function weekInput(): BondChartInput {
  const nowSec = WEEK_OPEN + 32_244;
  return {
    openSec: WEEK_OPEN,
    closeSec: WEEK_OPEN + 611_916,
    nowSec,
    openPrice: 30.0086,
    floor: 28.5013,
    bondNow: 28.5013,
    bondNowUnclamped: 30.0086 * (1 - 32_244 / 259_200),
    spotNow: 30.0086,
    purchases: [],
    decay: { lastDecaySec: WEEK_OPEN, lengthSec: 259_200 },
    capacityOhm: 100,
    soldOhm: 0,
    currentDebtOhm: 42.36,
  };
}

import { describe, expect, it } from "vitest";
import {
  bondTokenId,
  claimDate,
  discount,
  floorHitTime,
  formatUtc,
  minAmountOut,
  priceAfterPurchase,
  priceAtLastDecay,
  projectBondPrice,
  recentClaimDates,
  scaleMarketPrice,
} from "@/lib/bonds/bond-math";

describe("scaleMarketPrice", () => {
  it("turns a raw OHM/USDe market price into USDe per OHM", () => {
    expect(scaleMarketPrice(21590000000000000000000000000000000000n, 10n ** 27n, 9, 18)).toBe(
      21.59,
    );
  });
});

describe("claimDate", () => {
  it("rounds now + vesting down to midnight UTC", () => {
    expect(claimDate(Date.UTC(2026, 11, 8, 20, 40) / 1000, 691_200)).toBe(
      Date.UTC(2026, 11, 16) / 1000,
    );
  });
});

describe("discount", () => {
  it("is the share below spot", () => {
    expect(discount(21.59, 22.31)).toBeCloseTo(0.03227, 5);
  });
  it("is negative above spot", () => {
    expect(discount(21.59, 21.4)).toBeLessThan(0);
  });
  it("is undefined without a usable spot", () => {
    expect(discount(21.59, undefined)).toBeUndefined();
    expect(discount(21.59, 0)).toBeUndefined();
  });
});

describe("priceAfterPurchase", () => {
  it("scales price with the debt a payout adds", () => {
    expect(priceAfterPurchase(21.59, 1000, 46.32)).toBeCloseTo(22.59, 2);
  });
  it("returns the current price when there's no debt", () => {
    expect(priceAfterPurchase(21.59, 0, 46.32)).toBe(21.59);
  });
});

describe("minAmountOut", () => {
  it("allows 0.5% less than the quote", () => {
    expect(minAmountOut(46_320_000_000n)).toBe(46_088_400_000n);
  });
});

describe("formatUtc", () => {
  it("formats a timestamp as a UTC date and time", () => {
    expect(formatUtc(Date.UTC(2026, 11, 16) / 1000)).toBe("Dec 16, 00:00 UTC");
    expect(formatUtc(Date.UTC(2026, 0, 3, 9, 5) / 1000)).toBe("Jan 3, 09:05 UTC");
  });
});

describe("projectBondPrice", () => {
  const args = {
    nowSec: 1000,
    priceNow: 21.59,
    lastDecaySec: 0,
    decayLengthSec: 100_000,
    floor: 21.28,
  };

  it("equals the current price now", () => {
    expect(projectBondPrice(args, 1000)).toBeCloseTo(21.59, 10);
  });

  it("never rises and clamps to the floor", () => {
    let prev = Number.POSITIVE_INFINITY;
    for (let t = 1000; t <= 20_000; t += 250) {
      const p = projectBondPrice(args, t);
      expect(p).toBeLessThanOrEqual(prev);
      expect(p).toBeGreaterThanOrEqual(21.28);
      prev = p;
    }
    expect(projectBondPrice(args, 50_000)).toBe(21.28);
  });

  it("works when lastDecay is ahead of now (just after a purchase)", () => {
    const ahead = { ...args, lastDecaySec: 3000 };
    expect(projectBondPrice(ahead, 1000)).toBeCloseTo(21.59, 10);
    expect(projectBondPrice(ahead, 2000)).toBeLessThan(21.59);
  });
});

describe("floorHitTime", () => {
  it("is where the unclamped line crosses the floor", () => {
    const args = {
      nowSec: 1000,
      priceNow: 21.59,
      lastDecaySec: 0,
      decayLengthSec: 100_000,
      floor: 21.28,
    };
    const t = floorHitTime(args);
    expect(t).toBeCloseTo(100_000 - (21.28 * 99_000) / 21.59, 6);
    expect(projectBondPrice(args, (t ?? 0) - 1)).toBeGreaterThan(21.28);
  });
  it("is now when already on the floor", () => {
    expect(
      floorHitTime({
        nowSec: 1000,
        priceNow: 21.0,
        lastDecaySec: 0,
        decayLengthSec: 100_000,
        floor: 21.28,
      }),
    ).toBe(1000);
  });
});

describe("bondTokenId", () => {
  it("matches FixedTermTeller.getTokenId on mainnet", () => {
    expect(bondTokenId("0x64aa3364F17a4D01c6f1751Fd97C2BD3D7e7f1D5", 1_765_843_200)).toBe(
      43432100719038110549390063494480273701362281110152539903815731481653730598744n,
    );
  });
});

describe("recentClaimDates", () => {
  it("lists every UTC midnight from the days back to the days ahead, oldest first", () => {
    const now = Date.UTC(2026, 11, 20, 15, 30) / 1000;
    const dates = recentClaimDates(now, 2, 3);
    expect(dates.map((s) => new Date(s * 1000).toISOString())).toEqual([
      "2026-12-18T00:00:00.000Z",
      "2026-12-19T00:00:00.000Z",
      "2026-12-20T00:00:00.000Z",
      "2026-12-21T00:00:00.000Z",
      "2026-12-22T00:00:00.000Z",
      "2026-12-23T00:00:00.000Z",
    ]);
  });

  it("includes the claim date of a purchase made now", () => {
    const now = Date.UTC(2026, 11, 20, 15, 30) / 1000;
    expect(recentClaimDates(now, 30, 8)).toContain(claimDate(now, 691_200));
  });
});

describe("priceAtLastDecay", () => {
  // Sepolia market 1: opened at 30.0086 with a 3-day decay, read 8h57m in
  const live = {
    nowSec: 1_797_864_720,
    priceNow: 30.0086 * (1 - 32_244 / 259_200),
    lastDecaySec: 1_797_832_476,
    decayLengthSec: 259_200,
    floor: 28.5013,
  };

  it("undoes the decay since the last purchase, or since open", () => {
    expect(priceAtLastDecay(live)).toBeCloseTo(30.0086, 6);
  });

  it("is undefined once the debt has fully decayed", () => {
    expect(priceAtLastDecay({ ...live, nowSec: live.lastDecaySec + 259_200 })).toBeUndefined();
  });
});

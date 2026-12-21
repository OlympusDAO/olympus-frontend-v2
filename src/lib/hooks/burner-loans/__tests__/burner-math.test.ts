import { describe, expect, it } from "vitest";
import { parseUnits } from "viem";
import {
  WAD,
  crossoverOhmPrice,
  extensionOptions,
  healthFactor,
  loanStatus,
  maxPrincipalForCollateral,
  requiredUsdPerOhm,
  liquidationOhmPrice,
  withFeeBuffer,
  compositeFeeBudget,
  type PriceSnapshot,
  type RiskParams,
} from "../burner-math";

const usd = (v: string) => parseUnits(v, 18);
const ohm = (v: string) => parseUnits(v, 9);
const usde = (v: string) => parseUnits(v, 18);

// Launch parameters: 85% max LTV, 125% backing multiplier, USDe 18 decimals.
const risk: RiskParams = { maxLtvBps: 8500, backingMultiplierBps: 12500, collateralDecimals: 18 };
const prices = (ohmPrice: string, backing = "11.99"): PriceSnapshot => ({
  ohmUsdPrice: usd(ohmPrice),
  collateralUsdPrice: usd("1"),
  backingPerOhmUsd: usd(backing),
});

describe("requiredUsdPerOhm", () => {
  it("uses the market rule above the crossover", () => {
    const r = requiredUsdPerOhm(prices("22.40"), risk);
    expect(r.binding).toBe("market");
    // 22.40 / 0.85 = 26.3529…
    expect(Number(r.required) / 1e18).toBeCloseTo(26.3529, 3);
  });

  it("uses the backing floor below the crossover", () => {
    const r = requiredUsdPerOhm(prices("10"), risk);
    expect(r.binding).toBe("backing");
    expect(r.required).toBe(usd("14.9875"));
  });
});

describe("crossoverOhmPrice", () => {
  it("is maxLtv × multiplier × backing", () => {
    // 0.85 × 1.25 × 11.99 = 12.739375
    expect(crossoverOhmPrice(prices("22.40"), risk)).toBe(usd("12.739375"));
  });
});

describe("healthFactor", () => {
  it("returns undefined without debt", () => {
    expect(healthFactor(usde("1000"), 0n, prices("22.40"), risk)).toBeUndefined();
  });

  it("matches the design sample: 5,000 USDe against 180 OHM at $22.40", () => {
    const hf = healthFactor(usde("5000"), ohm("180"), prices("22.40"), risk);
    // 5000 / (180 × 22.40 / 0.85) = 1.0540…
    expect(Number(hf) / 1e18).toBeCloseTo(1.054, 3);
  });
});

describe("maxPrincipalForCollateral", () => {
  it("never exceeds health 1", () => {
    const p = prices("22.40");
    const max = maxPrincipalForCollateral(usde("5000"), p, risk);
    expect(healthFactor(usde("5000"), max, p, risk)! >= WAD).toBe(true);
    expect(healthFactor(usde("5000"), max + ohm("0.001"), p, risk)! < WAD).toBe(true);
  });

  it("caps at the backing floor when OHM is cheap", () => {
    // 1,000 USDe / 14.9875 = 66.72 OHM
    const max = maxPrincipalForCollateral(usde("1000"), prices("10"), risk);
    expect(Number(max) / 1e9).toBeCloseTo(66.72, 2);
  });
});

describe("liquidationOhmPrice", () => {
  it("matches the design sample liquidation price", () => {
    const s = liquidationOhmPrice(usde("5000"), ohm("180"), prices("22.40"), risk);
    expect(s?.belowBackingFloor).toBe(false);
    // 5000 × 0.85 / 180 = 23.611…
    expect(Number(s?.price) / 1e18).toBeCloseTo(23.611, 3);
  });

  it("flags positions below the backing floor", () => {
    const s = liquidationOhmPrice(usde("1000"), ohm("70"), prices("10"), risk);
    expect(s?.belowBackingFloor).toBe(true);
  });
});

describe("extensionOptions", () => {
  const day = 86_400;
  it("disallows terms past now + horizon", () => {
    const now = 1_000_000;
    const options = extensionOptions({
      maturity: now + 3 * day,
      now,
      termLength: 30 * day,
      maxMaturityHorizon: 90 * day,
    });
    expect(options.map((o) => o.allowed)).toEqual([true, true, false]);
  });
});

describe("loanStatus", () => {
  const now = 1_000_000;
  it("is liquidatable at maturity even when healthy", () => {
    expect(loanStatus({ debtOhm: 1n, maturity: now, health: WAD * 2n, now })).toBe("liquidatable");
  });
  it("is due soon within 7 days", () => {
    expect(loanStatus({ debtOhm: 1n, maturity: now + 3 * 86_400, health: WAD * 2n, now })).toBe(
      "due-soon",
    );
  });
  it("is liquidatable below health 1", () => {
    expect(loanStatus({ debtOhm: 1n, maturity: now + 30 * 86_400, health: WAD - 1n, now })).toBe(
      "liquidatable",
    );
  });
});

describe("withFeeBuffer", () => {
  it("keeps zero fees at zero", () => {
    expect(withFeeBuffer(0n)).toBe(0n);
  });
  it("adds 1% rounded up", () => {
    expect(withFeeBuffer(101n)).toBe(103n);
  });
});

describe("compositeFeeBudget", () => {
  it("buffers the previewed fee like the plain borrow flow", () => {
    expect(compositeFeeBudget({ feeFree: false, previewFee: 101n })).toBe(withFeeBuffer(101n));
  });
  it("is zero on a fee-free market and falls back to the upper bound without a preview", () => {
    expect(compositeFeeBudget({ feeFree: true, previewFee: 101n })).toBe(0n);
    expect(compositeFeeBudget({ feeFree: false, upperBound: 500n })).toBe(500n);
    expect(compositeFeeBudget({ feeFree: false })).toBe(0n);
  });
});

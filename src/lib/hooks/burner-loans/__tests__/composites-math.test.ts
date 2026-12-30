import { describe, expect, it } from "vitest";
import { parseUnits } from "viem";
import {
  WAD,
  borrowForExposure,
  healthFactor,
  leverageCollateral,
  maxIn,
  maxLeverageBorrow,
  minOut,
} from "../burner-math";

const prices = {
  ohmUsdPrice: parseUnits("22.40", 18),
  collateralUsdPrice: parseUnits("1", 18),
  backingPerOhmUsd: parseUnits("11.99", 18),
};
const risk = { maxLtvBps: 8500, backingMultiplierBps: 12500, collateralDecimals: 18 };

describe("slippage bounds", () => {
  it("floors the minimum out and ceils the maximum in", () => {
    expect(minOut(10_000n, 50)).toBe(9_950n);
    expect(maxIn(10_000n, 50)).toBe(10_050n);
    expect(minOut(1n, 50)).toBe(0n);
    expect(maxIn(1n, 50)).toBe(2n);
  });
});

describe("borrowForExposure", () => {
  it("borrows (exposure − 1) × equity worth of OHM", () => {
    const ohm = borrowForExposure(parseUnits("10000", 18), 20_000, parseUnits("22.40", 18));
    expect(ohm).toBe(446_428_571_428n);
  });

  it("is zero at 1×", () => {
    expect(borrowForExposure(parseUnits("10000", 18), 10_000, parseUnits("22.40", 18))).toBe(0n);
  });

  it("2× on 10,000 USDe lands near the board's health of 1.69", () => {
    const h = healthFactor(parseUnits("20000", 18), parseUnits("449", 9), prices, risk)!;
    expect(Number((h * 100n) / WAD) / 100).toBe(1.69);
  });
});

describe("leverage limit", () => {
  const q = parseUnits("22.40", 18); // USDe per OHM from the pool
  it("collateral grows by the sold OHM, less slippage", () => {
    expect(leverageCollateral(parseUnits("10000", 18), parseUnits("100", 9), q, 0)).toBe(
      parseUnits("12240", 18),
    );
    expect(leverageCollateral(0n, parseUnits("100", 9), q, 50)).toBe(parseUnits("2228.8", 18));
  });

  it("finds the largest borrow that keeps health at 1", () => {
    const b = maxLeverageBorrow({
      collateral: parseUnits("10000", 18),
      debtOhm: 0n,
      ohmToCollateral: q,
      slippageBps: 0,
      prices,
      risk,
    });
    expect(b).toBeGreaterThan(parseUnits("2525", 9));
    expect(b).toBeLessThan(parseUnits("2531", 9));
    const h =
      healthFactor(leverageCollateral(parseUnits("10000", 18), b, q, 0), b, prices, risk) ?? 0n;
    expect(h >= WAD).toBe(true);
  });
});

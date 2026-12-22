import { describe, expect, it } from "vitest";
import { isMusdepHolding } from "@/modules/pulse/utils/mellow-holdings";

describe("isMusdepHolding", () => {
  it("matches the live shares and every redemption stage the indexer reports", () => {
    for (const token of [
      "Mellow USDe+ (MUSDep)",
      "MUSDep - Pending redemption",
      "USDe - Mellow redemption claim",
      "USDe - Mellow claimable redemption",
    ]) {
      expect(isMusdepHolding(token)).toBe(true);
    }
  });

  it("leaves other holdings alone, including the USDG Mellow vault and plain USDe", () => {
    for (const token of [
      "Staked USDe (sUSDe)",
      "USDe",
      "rUSDG - Pending redemption",
      "USDG - Mellow redemption claim",
      "USDG - Mellow claimable redemption",
    ]) {
      expect(isMusdepHolding(token)).toBe(false);
    }
  });
});

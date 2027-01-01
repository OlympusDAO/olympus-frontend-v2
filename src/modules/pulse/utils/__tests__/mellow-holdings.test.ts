import { describe, expect, it } from "vitest";
import { isMusdepHolding } from "@/modules/pulse/utils/mellow-holdings";

describe("isMusdepHolding", () => {
  it("matches only live Mellow share labels, not fixed redemption claims", () => {
    for (const token of ["Mellow USDe+ (MUSDep)"]) {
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

import {
  estimateWeeklyVaultRevenue,
  fetchMellowVaultRates,
  getMellowVaultHoldings,
  getMellowVaultId,
  getMellowVaultRate,
  MELLOW_VAULTS,
} from "@/modules/pulse/utils/mellow-holdings";

const sample = (id: "musdep" | "rusdg", apy = 5, updatedAt = 1_800_000_000) => {
  const vault = MELLOW_VAULTS.find((item) => item.id === id)!;
  return {
    type: "core-vault",
    chain_id: vault.chainId,
    address: vault.address,
    apr_breakdown: [
      {
        id: "core-vault",
        type: "yield",
        apy,
        apy_timeweighted_14d: apy + 2,
        apy_sma_7d: 99,
        updated_at: updatedAt,
        time_range: 1_209_600,
      },
    ],
  };
};

describe("Mellow vault identification and rates", () => {
  it("matches only the right network and vault share identity", () => {
    expect(getMellowVaultId("Mellow USDe+ (MUSDep)", "Ethereum")).toBe("musdep");
    expect(getMellowVaultId("rUSDG", "Robinhood")).toBe("rusdg");
    expect(getMellowVaultId("rUSDG", "Ethereum")).toBeUndefined();
    expect(getMellowVaultId("unrelated rUSDG token", "Robinhood")).toBeUndefined();
    expect(getMellowVaultId("USDe", "Ethereum")).toBeUndefined();
  });

  it("uses the reported core-vault APY and validates the vault identity and freshness", () => {
    const now = 1_800_000_000;
    const valid = sample("musdep", 7.25, now - 300);
    expect(getMellowVaultRate([valid], "musdep", now)?.apy).toBe(7.25);
    expect(getMellowVaultRate([valid], "musdep", now)?.methodology).toBe("mellow_reported_apy");
    expect(
      getMellowVaultRate([{ ...valid, address: MELLOW_VAULTS[1].address }], "musdep", now),
    ).toBeUndefined();
    expect(getMellowVaultRate([{ ...valid, chain_id: 4663 }], "musdep", now)).toBeUndefined();
    expect(
      getMellowVaultRate(
        [{ ...valid, apr_breakdown: [{ ...valid.apr_breakdown[0], apy: null }] }],
        "musdep",
        now,
      ),
    ).toBeUndefined();
    expect(getMellowVaultRate([sample("musdep", 0, now)], "musdep", now)?.apy).toBe(0);
    expect(getMellowVaultRate([sample("musdep", 5, now - 86401)], "musdep", now)).toBeUndefined();
  });

  it("handles each vault independently and tolerates a failed API request", async () => {
    const now = Date.now() / 1000;
    const payload = [sample("rusdg", 4, now)];
    const rates = await fetchMellowVaultRates(
      async () => ({ ok: true, json: async () => payload }) as Response,
    );
    expect(rates.rusdg?.apy).toBe(4);
    expect(rates.musdep).toBeUndefined();
    const failed = await fetchMellowVaultRates(async () => {
      throw new Error("offline");
    });
    expect(failed).toEqual({});
  });

  it("aggregates share-token addresses only and excludes fixed redemption claims", () => {
    expect(
      getMellowVaultHoldings([
        {
          token: "Mellow USDe+ (MUSDep)",
          blockchain: "Ethereum",
          address: "0x31430a47071859cb1a9721166a41ec7588eae7f6",
          value: 400,
        },
        { token: "MUSDep - Pending redemption", blockchain: "Ethereum", value: 40 },
        {
          token: "rUSDG",
          blockchain: "Robinhood",
          address: "0xf04c58853d54f2445989108c29087f1a61c034cb",
          value: 600,
        },
        {
          token: "rUSDG",
          blockchain: "Robinhood",
          address: "0xCe939C136cFfd80747e61f45F17EFdcd4D4abD3B",
          value: 9999,
        },
        { token: "USDe", blockchain: "Ethereum", value: 800 },
      ]),
    ).toEqual({ musdep: 400, rusdg: 600 });
  });

  it("uses the current weekly estimate convention", () => {
    expect(estimateWeeklyVaultRevenue(1_040_000, 5)).toBe(1_000);
    expect(estimateWeeklyVaultRevenue(1_040_000, 4)).toBe(800);
  });
});

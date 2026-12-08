import { act, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bondTokenId } from "@/lib/bonds/bond-math";
import { renderHookWithProviders } from "@/test/test-utils";
import { useMyBonds } from "../useMyBonds";

const OHM = "0x64aa3364F17a4D01c6f1751Fd97C2BD3D7e7f1D5";
const TELLER = "0x007f7735baf391e207e3aa380bb53c4bd9a5fed6";
const TELLER_V1 = "0x007f77b5c1d5ef3c3b3b6df5c1b5f6d6b7f3c1a2";
const USER = "0x00000000000000000000000000000000000000a1";
const day = (d: number) => Date.UTC(2026, 11, d) / 1000;

const stableResults = vi.hoisted(() => new Map<string, bigint[]>());
const state = vi.hoisted(() => ({
  purchases: [] as Record<string, string>[],
  balances: {} as Record<string, bigint>,
}));

vi.mock("@/generated/indexer", () => ({
  getBondsMarkets: async () => ({
    data: [
      {
        marketId: "557",
        bondContract: "0x007f7a1cb838a872515c8ebd16be4b14ef43a222",
        owner: "0x245cc372c84b3645bf0ffe6538620b04a217988b",
        payoutToken: OHM.toLowerCase(),
      },
    ],
  }),
  getBondsPurchases: async () => ({ data: state.purchases }),
}));

vi.mock("wagmi", () => ({
  useReadContract: (cfg: {
    functionName: string;
    args?: [string[], bigint[]];
    query?: { enabled?: boolean };
  }) => {
    if (cfg.functionName !== "balanceOfBatch" || cfg.query?.enabled === false || !cfg.args) {
      return { data: undefined, isLoading: false };
    }
    // Like wagmi's structural sharing: same result, same reference.
    const key = cfg.args[1].map(String).join(",");
    const data = cfg.args[1].map((id) => state.balances[String(id)] ?? 0n);
    const prev = stableResults.get(key);
    if (prev && prev.length === data.length && prev.every((v, i) => v === data[i])) {
      return { data: prev, isLoading: false };
    }
    stableResults.set(key, data);
    return { data, isLoading: false };
  },
}));

function purchase(id: string, expirySec: number, contract = TELLER) {
  return {
    id,
    marketId: "557",
    contract,
    timestamp: String((expirySec - 8 * 86400) * 1000),
    expiryTimestamp: String(expirySec * 1000),
    amountInQuoteToken: "1000",
    payoutInPayoutToken: "46.3",
    transaction: "0x1",
  };
}

describe("useMyBonds", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(Date.UTC(2026, 11, 10, 13, 50));
    state.purchases = [];
    state.balances = {};
    stableResults.clear();
  });
  afterEach(() => vi.useRealTimers());

  it("lists bonds with a balance and splits claimable from vesting", async () => {
    state.purchases = [purchase("a", day(4)), purchase("b", day(9)), purchase("c", day(16))];
    state.balances = {
      [String(bondTokenId(OHM, day(4)))]: 52_800_000_000n,
      [String(bondTokenId(OHM, day(16)))]: 64_720_000_000n,
    };
    const { result } = renderHookWithProviders(() => useMyBonds(USER));
    await waitFor(() => expect(result.current.bonds).toHaveLength(2));
    expect(result.current.bonds.map((b) => b.expirySec)).toEqual([day(4), day(16)]);
    expect(result.current.bonds[0].claimable).toBe(true);
    expect(result.current.bonds[1].claimable).toBe(false);
    expect(result.current.claimableOhm).toBeCloseTo(52.8, 9);
    expect(result.current.vestingOhm).toBeCloseTo(64.72, 9);
  });

  it("shows a just-bought bond before the indexer has it", async () => {
    state.balances = { [String(bondTokenId(OHM, day(17)))]: 30_000_000_000n };
    const { result } = renderHookWithProviders(() => useMyBonds(USER));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.bonds).toEqual([]);
    act(() => result.current.addPending(day(17)));
    await waitFor(() => expect(result.current.bonds).toHaveLength(1));
    expect(result.current.bonds[0].amountOhm).toBe(30);
  });

  it("turns a bond claimable once its date passes while the page is open", async () => {
    state.purchases = [purchase("c", day(16))];
    state.balances = { [String(bondTokenId(OHM, day(16)))]: 64_720_000_000n };
    const { result, rerender } = renderHookWithProviders(() => useMyBonds(USER));
    await waitFor(() => expect(result.current.bonds).toHaveLength(1));
    expect(result.current.bonds[0].claimable).toBe(false);
    vi.setSystemTime(Date.UTC(2026, 11, 16, 0, 5));
    rerender();
    expect(result.current.bonds[0].claimable).toBe(true);
    expect(result.current.claimableOhm).toBeCloseTo(64.72, 9);
  });

  it("ignores purchases from other tellers", async () => {
    state.purchases = [purchase("a", day(4), TELLER_V1)];
    state.balances = { [String(bondTokenId(OHM, day(4)))]: 52_800_000_000n };
    const { result } = renderHookWithProviders(() => useMyBonds(USER));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.bonds).toEqual([]);
  });
});

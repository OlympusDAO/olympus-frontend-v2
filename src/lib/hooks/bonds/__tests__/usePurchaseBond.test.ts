import { act, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { minAmountOut } from "@/lib/bonds/bond-math";
import type { MyBond } from "@/lib/hooks/bonds/useMyBonds";
import type { ReserveBondMarket } from "@/lib/hooks/bonds/useReserveBondMarkets";
import { renderHookWithProviders } from "@/test/test-utils";
import { bondErrorKind, useClaimBonds, usePurchaseBond } from "../usePurchaseBond";

const ACCOUNT = "0x00000000000000000000000000000000000000a1";
const TREASURY = "0xa8687A15D4BE32CC8F0a8a7B9704a4C3993D9613";

const s = vi.hoisted(() => ({
  isLive: true,
  simulateError: null as Error | null,
  writes: [] as { fn: string; args: readonly unknown[] }[],
}));

vi.mock("wagmi", () => ({
  useAccount: () => ({ address: "0x00000000000000000000000000000000000000a1" }),
  usePublicClient: () => ({
    readContract: async () => s.isLive,
    simulateContract: async () => {
      if (s.simulateError) throw s.simulateError;
      return { result: [0n, 0] };
    },
  }),
}));
vi.mock("@/lib/hooks/useTokenAllowance.tsx", () => ({
  useTokenAllowance: () => ({ allowance: 0n, queryKey: ["allowance"] }),
}));
vi.mock("@/lib/hooks/useTokenApproval.tsx", () => ({
  useTokenApproval: () => ({ approve: vi.fn(), isPending: false, isSuccess: false, error: null }),
}));
vi.mock("@/lib/hooks/useContractWriteFlow", () => ({
  useContractWriteFlow: ({ functionName }: { functionName: string }) => ({
    write: async ({ args }: { args: readonly unknown[] }) => {
      s.writes.push({ fn: functionName, args });
    },
    isPending: false,
    isSuccess: false,
    error: null,
    hash: undefined,
    reset: vi.fn(),
  }),
}));

const market = {
  id: 557n,
  quoteToken: {
    address: "0x4c9EDD5852cd905f086C759E8383e09bff1E68B3",
    symbol: "USDe",
    decimals: 18,
  },
  vestingSec: 691_200,
} as ReserveBondMarket;

describe("usePurchaseBond", () => {
  beforeEach(() => {
    s.isLive = true;
    s.simulateError = null;
    s.writes = [];
  });

  it("sends purchase with the treasury as referrer and 0.5% slippage", async () => {
    const { result } = renderHookWithProviders(() => usePurchaseBond(market));
    await act(() =>
      result.current.purchase({ amountRaw: 10n ** 21n, quotePayoutRaw: 46_320_000_000n }),
    );
    expect(s.writes).toEqual([
      {
        fn: "purchase",
        args: [ACCOUNT, TREASURY, 557n, 10n ** 21n, minAmountOut(46_320_000_000n)],
      },
    ]);
  });

  it("doesn't send to a market that just closed", async () => {
    s.isLive = false;
    const { result } = renderHookWithProviders(() => usePurchaseBond(market));
    await act(() =>
      result.current.purchase({ amountRaw: 10n ** 21n, quotePayoutRaw: 46_320_000_000n }),
    );
    expect(s.writes).toEqual([]);
    await waitFor(() => expect(result.current.error).toBe("market-closed"));
  });

  it("reports a price move instead of sending a purchase that would revert", async () => {
    s.simulateError = new Error(
      "reverted with the following reason: Auctioneer_AmountLessThanMinimum()",
    );
    const { result } = renderHookWithProviders(() => usePurchaseBond(market));
    await act(() =>
      result.current.purchase({ amountRaw: 10n ** 21n, quotePayoutRaw: 46_320_000_000n }),
    );
    expect(s.writes).toEqual([]);
    await waitFor(() => expect(result.current.error).toBe("price-moved"));
  });

  it("needs approval when allowance is short", () => {
    const { result } = renderHookWithProviders(() => usePurchaseBond(market));
    expect(result.current.needsApproval(1n)).toBe(true);
  });
});

describe("bondErrorKind", () => {
  it("classifies wallet and contract errors", () => {
    expect(bondErrorKind(new Error("User rejected the request."))).toBe("rejected");
    expect(bondErrorKind(new Error("Auctioneer_MarketNotActive()"))).toBe("market-closed");
    expect(bondErrorKind(new Error("Auctioneer_AmountLessThanMinimum()"))).toBe("price-moved");
    expect(bondErrorKind(new Error("boom"))).toBe("unknown");
  });
});

describe("useClaimBonds", () => {
  beforeEach(() => {
    s.writes = [];
  });
  const bond = (id: bigint, raw: bigint): MyBond => ({
    tokenId: id,
    expirySec: 0,
    amountOhm: Number(raw) / 1e9,
    amountRaw: raw,
    claimable: true,
  });

  it("redeems one bond directly", async () => {
    const { result } = renderHookWithProviders(() => useClaimBonds());
    await act(() => result.current.claim([bond(1n, 5n)]));
    expect(s.writes).toEqual([{ fn: "redeem", args: [1n, 5n] }]);
  });

  it("batches several bonds", async () => {
    const { result } = renderHookWithProviders(() => useClaimBonds());
    await act(() => result.current.claim([bond(1n, 5n), bond(2n, 7n)]));
    expect(s.writes).toEqual([
      {
        fn: "batchRedeem",
        args: [
          [1n, 2n],
          [5n, 7n],
        ],
      },
    ]);
  });
});

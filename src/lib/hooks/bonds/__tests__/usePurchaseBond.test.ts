import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { encodeErrorResult, getContractError, parseAbi, RawContractError } from "viem";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { claimDate, minAmountOut } from "@/lib/bonds/bond-math";
import { reserveBondKeys } from "@/lib/hooks/bonds/reserveBondIndexer";
import type { MyBond } from "@/lib/hooks/bonds/useMyBonds";
import type { ReserveBondMarket } from "@/lib/hooks/bonds/useReserveBondMarkets";
import { renderHookWithProviders } from "@/test/test-utils";
import {
  BOND_PURCHASE_ABI,
  bondErrorKind,
  useClaimBonds,
  usePurchaseBond,
} from "../usePurchaseBond";

const ACCOUNT = "0x00000000000000000000000000000000000000a1";
const TREASURY = "0xa8687A15D4BE32CC8F0a8a7B9704a4C3993D9613";

const s = vi.hoisted(() => ({
  isLive: true,
  simulateError: null as Error | null,
  writes: [] as { fn: string; args: readonly unknown[] }[],
  simulateDelay: 0,
  success: false,
  receipt: null as null | Promise<{ blockNumber: bigint }>,
}));

vi.mock("@/lib/hooks/bonds/useBondChainId", () => ({ useBondChainId: () => 1 }));
vi.mock("wagmi", () => ({
  useAccount: () => ({ address: "0x00000000000000000000000000000000000000a1" }),
  usePublicClient: () => ({
    readContract: async () => s.isLive,
    simulateContract: async () => {
      if (s.simulateDelay) await new Promise((r) => setTimeout(r, s.simulateDelay));
      if (s.simulateError) throw s.simulateError;
      return { result: [0n, 0] };
    },
    getTransactionReceipt: () => s.receipt,
    getBlock: async () => ({ timestamp: 1_765_300_000n }),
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
    isSuccess: functionName === "purchase" && s.success,
    error: null,
    hash: functionName === "purchase" && s.success ? "0xabc" : undefined,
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
    s.simulateDelay = 0;
    s.success = false;
    s.receipt = null;
  });

  const withClient = () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children);
    return { client, wrapper };
  };

  it("records the claim date even if the card unmounts before the receipt arrives", async () => {
    // The purchase that sells out a market unmounts the card on the next refetch.
    let resolve!: (r: { blockNumber: bigint }) => void;
    s.receipt = new Promise((r) => {
      resolve = r;
    });
    s.success = true;
    const { client, wrapper } = withClient();
    const { unmount } = renderHook(() => usePurchaseBond(market), { wrapper });
    unmount();
    resolve({ blockNumber: 1n });
    await waitFor(() =>
      expect(client.getQueryData(reserveBondKeys.pending(ACCOUNT))).toEqual([
        claimDate(1_765_300_000, 691_200),
      ]),
    );
  });

  it("refreshes the price and quote after a price move", async () => {
    s.simulateError = new Error(
      "reverted with the following reason: Auctioneer_AmountLessThanMinimum()",
    );
    const { client, wrapper } = withClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => usePurchaseBond(market), { wrapper });
    await act(() =>
      result.current.purchase({ amountRaw: 10n ** 21n, quotePayoutRaw: 46_320_000_000n }),
    );
    expect(spy).toHaveBeenCalledWith({ queryKey: ["readContract"] });
    expect(spy).toHaveBeenCalledWith({ queryKey: ["readContracts"] });
  });

  it("sends one purchase when the button is clicked twice", async () => {
    s.simulateDelay = 20;
    const { result } = renderHookWithProviders(() => usePurchaseBond(market));
    const args = { amountRaw: 10n ** 21n, quotePayoutRaw: 46_320_000_000n };
    await act(() => Promise.all([result.current.purchase(args), result.current.purchase(args)]));
    expect(s.writes).toHaveLength(1);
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
    expect(bondErrorKind(new Error("Auctioneer_AmountLessThanMinimum()"))).toBe("price-moved");
    expect(bondErrorKind(new Error("boom"))).toBe("unknown");
  });

  // Errors as the deployed BondFixedTermSDA declares them. They bubble up through
  // Teller.purchase, whose own ABI doesn't include them.
  it.each([
    ["Auctioneer_MarketConcluded", [1_765_300_000n], "market-closed"],
    ["Auctioneer_NotEnoughCapacity", [], "market-closed"],
    ["Auctioneer_MaxPayoutExceeded", [], "market-closed"],
    ["Auctioneer_AmountLessThanMinimum", [], "price-moved"],
  ] as const)("decodes the deployed %s revert", (errorName, args, kind) => {
    const deployed = parseAbi([
      "error Auctioneer_MarketConcluded(uint256 conclusion_)",
      "error Auctioneer_NotEnoughCapacity()",
      "error Auctioneer_MaxPayoutExceeded()",
      "error Auctioneer_AmountLessThanMinimum()",
    ]);
    const data = encodeErrorResult({ abi: deployed, errorName, args } as Parameters<
      typeof encodeErrorResult
    >[0]);
    const error = getContractError(new RawContractError({ data }), {
      abi: BOND_PURCHASE_ABI,
      functionName: "purchase",
      args: [],
    });
    expect(bondErrorKind(error)).toBe(kind);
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

import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHookWithProviders } from "@/test/test-utils";
import { useBondPurchases } from "../useBondPurchases";

const env = vi.hoisted(() => ({ chainId: 1 as number, indexerCalls: 0 }));
vi.mock("@/lib/hooks/bonds/useBondChainId", () => ({ useBondChainId: () => env.chainId }));
vi.mock("@/generated/indexer", () => ({
  getBondsPurchases: async () => {
    env.indexerCalls++;
    return {
      data: [
        {
          id: "1",
          marketId: "557",
          contract: "0x007f7735baf391e207e3aa380bb53c4bd9a5fed6",
          timestamp: "1765229400000",
          transaction: "0xabc",
          amountInQuoteToken: "2941.93",
          payoutInPayoutToken: "132.4",
          expiryTimestamp: "1765843200000",
          priceAfterInQuoteToken: "22.34",
          ohmSpotInQuoteToken: "22.44",
        },
        {
          id: "2",
          marketId: "557",
          contract: "0x007f7735baf391e207e3aa380bb53c4bd9a5fed6",
          timestamp: "1765235520000",
          transaction: "0xdef",
          amountInQuoteToken: "3664.17",
          payoutInPayoutToken: "165.5",
          expiryTimestamp: "1765843200000",
        },
        {
          id: "3",
          marketId: "557",
          contract: "0x007f77b5c1d5ef3c3b3b6df5c1b5f6d6b7f3c1a2",
          timestamp: "1765236000000",
          transaction: "0x999",
          amountInQuoteToken: "10",
          payoutInPayoutToken: "1",
          expiryTimestamp: "1765843200000",
        },
      ],
    };
  },
}));

describe("useBondPurchases", () => {
  beforeEach(() => {
    env.chainId = 1;
    env.indexerCalls = 0;
  });

  it("never asks the mainnet indexer for a Sepolia market id", async () => {
    env.chainId = 11155111;
    const { result } = renderHookWithProviders(() => useBondPurchases(557n));
    await new Promise((r) => setTimeout(r, 50));
    expect(result.current.purchases).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(env.indexerCalls).toBe(0);
  });

  it("maps indexer rows from this teller to chart purchases", async () => {
    const { result } = renderHookWithProviders(() => useBondPurchases(557n));
    await waitFor(() => expect(result.current.purchases).toHaveLength(2));
    const [a, b] = result.current.purchases;
    expect(a.timeSec).toBe(1_765_229_400);
    expect(a.pricePaid).toBeCloseTo(2941.93 / 132.4, 9);
    expect(a.priceAfter).toBe(22.34);
    expect(a.spot).toBe(22.44);
    expect(a.tx).toBe("0xabc");
    expect(b.priceAfter).toBeUndefined();
    expect(b.spot).toBeUndefined();
  });
});

import { waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHookWithProviders } from "@/test/test-utils";
import { useLastReserveMarket } from "../useLastReserveMarket";

const s = vi.hoisted(() => ({ fetches: 0 }));

vi.mock("@/lib/hooks/bonds/useBondChainId", () => ({ useBondChainId: () => 1 }));
vi.mock("wagmi", () => ({ useReadContract: () => ({ data: "USDe" }) }));
vi.mock("@/lib/hooks/bonds/reserveBondIndexer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../reserveBondIndexer")>()),
  fetchReserveMarketRows: async () => {
    s.fetches += 1;
    return [];
  },
  fetchReservePurchases: async () => [],
}));

describe("useLastReserveMarket", () => {
  beforeEach(() => {
    s.fetches = 0;
  });

  it("looks again when the live market goes away", async () => {
    // While a market is live, nothing has ended yet. When it ends with the page open,
    // the cached answer must not stand in for the market that just ended.
    const { rerender } = renderHookWithProviders(
      ({ live }: { live: bigint[] }) => useLastReserveMarket(live),
      { initialProps: { live: [1009n] } },
    );
    await waitFor(() => expect(s.fetches).toBe(1));
    rerender({ live: [] });
    await waitFor(() => expect(s.fetches).toBe(2));
  });
});

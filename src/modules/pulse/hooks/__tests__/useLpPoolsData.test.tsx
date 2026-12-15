import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useLpPoolsData } from "../useLpPoolsData";

const { positions } = vi.hoisted(() => ({
  positions: [
    { name: "UniswapV3 0.3% WETH-OHM", blockchain: "Ethereum" },
    { name: "UniswapV3 WETH-OHM", blockchain: "Ethereum" },
    { name: "UniswapV3 1% WETH-OHM", blockchain: "Ethereum" },
    { name: "Kodiak OHM-HONEY LP", blockchain: "Berachain" },
    { name: "Beradrome Kodiak OHM-HONEY LP", blockchain: "Berachain" },
    { name: "Unknown OHM Pool", blockchain: "Ethereum" },
  ].map((row) => ({ ...row, value: 520_000, valueExcludingOhm: 260_000 })),
}));

vi.mock("../useReserveBalances", () => ({
  useReserveBalances: () => ({ data: { lpPositions: positions } }),
}));

function renderPools() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => useLpPoolsData(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("LP fee source coverage", () => {
  it("resolves current and historical labels without mixing fee tiers or reward APR", async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (url.endsWith("/vaults")) {
        return {
          ok: true,
          json: async () => ({
            data: [{ id: "0x98bdeede9a45c28d229285d9d6e9139e9f505391", apr: 2, totalApr: 90 }],
          }),
        };
      }
      const apyBase7d = url.endsWith("dea7e764-1c6a-4d51-bb35-5f428fc85b57") ? 10 : 3;
      return { ok: true, json: async () => ({ data: [{ apyBase: 1, apyBase7d }] }) };
    });
    vi.stubGlobal("fetch", fetchMock);
    const { result } = renderPools();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.map((row) => row.weeklyFees)).toEqual([
      1000,
      1000,
      300,
      200,
      200,
      null,
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://yields.llama.fi/chart/dea7e764-1c6a-4d51-bb35-5f428fc85b57",
    );
    expect(fetchMock).toHaveBeenCalledWith("https://backend.kodiak.finance/vaults");
  });

  it("keeps genuine source failures unavailable rather than reporting zero fees", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Source unavailable")));
    const { result } = renderPools();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.every((row) => row.weeklyFees === null)).toBe(true);
  });

  it("preserves a genuine zero fee rate", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: [{ apyBase: 0, apyBase7d: 0 }] }),
      }),
    );
    const { result } = renderPools();
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.[0].weeklyFees).toBe(0);
  });
});

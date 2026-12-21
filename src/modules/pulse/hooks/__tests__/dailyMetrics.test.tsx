import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useBackingHistory } from "@/lib/hooks/liveness/useBackingHistory";
import { publicMetricQuery } from "@/lib/hooks/liveness/publicMetricQuery";
import { startDate } from "@/lib/hooks/liveness/dailyMetrics";
import { useOhmPriceHistory } from "../useOhmPriceHistory";
import { useTreasuryMetrics } from "../useTreasuryMetrics";

const { getDailyMetrics } = vi.hoisted(() => ({ getDailyMetrics: vi.fn() }));
vi.mock("@/lib/treasury-subgraph-client", () => ({
  treasurySubgraphClient: { getDailyMetrics },
}));

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  vi.restoreAllMocks();
});

function renderMetrics() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(
    (days: number) => ({
      price: useOhmPriceHistory(days).data,
      backing: useBackingHistory(days).data,
      latest: useTreasuryMetrics().data,
    }),
    {
      initialProps: 30,
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
    },
  );
}

it("shares the overview request, preserves incomplete price rows and filters shorter windows locally", async () => {
  const row = { ohmPrice: "15", treasuryLiquidBackingPerOhmBacked: "12", crossChainComplete: true };
  getDailyMetrics.mockResolvedValue([
    { ...row, date: startDate(2) },
    { ...row, date: startDate(0), ohmPrice: "16", crossChainComplete: false },
    { ...row, date: startDate(10) },
  ]);
  const view = renderMetrics();
  await waitFor(() => expect(view.result.current.price?.dataPoints).toHaveLength(3));
  expect(view.result.current.price?.dataPoints.map((p) => p.date)).toEqual([
    startDate(10),
    startDate(2),
    startDate(0),
  ]);
  expect(view.result.current.latest?.ohmPrice).toBe(16);
  view.rerender(7);
  expect(view.result.current.price?.dataPoints).toHaveLength(2);
  expect(view.result.current.backing?.dataPoints).toEqual([
    { date: startDate(2), backing: 12, ohmPrice: 15 },
  ]);
  expect(getDailyMetrics).toHaveBeenCalledTimes(1);
  view.unmount();

  const reload = renderMetrics();
  expect(reload.result.current.latest?.ohmPrice).toBe(16);
  expect(getDailyMetrics).toHaveBeenCalledTimes(2);
});

it("expires saved results and continues fetching without storage", async () => {
  const query = publicMetricQuery(["test"], 1000, async () => 42);
  const now = Date.now();
  const clock = vi.spyOn(Date, "now").mockReturnValue(now);
  await query.queryFn();
  expect(query.initialData()).toBe(42);
  clock.mockReturnValue(now + 1000);
  expect(query.initialData()).toBeUndefined();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("quota");
  });
  await expect(query.queryFn()).resolves.toBe(42);
});

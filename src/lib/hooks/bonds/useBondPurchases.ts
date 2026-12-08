import { useQuery } from "@tanstack/react-query";
import type { ChartPurchase } from "@/lib/bonds/chart-model";
import {
  fetchReservePurchases,
  reserveBondKeys,
  toChartPurchase,
} from "@/lib/hooks/bonds/reserveBondIndexer";

/** Purchases in one market, oldest first. */
export function useBondPurchases(marketId?: bigint): {
  purchases: ChartPurchase[];
  isLoading: boolean;
} {
  const id = marketId?.toString();
  const { data, isLoading } = useQuery({
    queryKey: reserveBondKeys.purchases(id ?? ""),
    queryFn: async () =>
      (await fetchReservePurchases(id ? [id] : []))
        .map(toChartPurchase)
        .sort((a, b) => a.timeSec - b.timeSec),
    enabled: !!id,
    refetchInterval: 30_000,
  });
  return { purchases: data ?? [], isLoading: !!id && isLoading };
}

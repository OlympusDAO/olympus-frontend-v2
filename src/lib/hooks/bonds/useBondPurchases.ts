import { useQuery } from "@tanstack/react-query";
import { hasBondIndexer } from "@/lib/bonds/chain";
import type { ChartPurchase } from "@/lib/bonds/chart-model";
import {
  fetchReservePurchases,
  reserveBondKeys,
  toChartPurchase,
} from "@/lib/hooks/bonds/reserveBondIndexer";
import { useBondChainId } from "@/lib/hooks/bonds/useBondChainId";

/** Purchases in one market, oldest first. */
export function useBondPurchases(marketId?: bigint): {
  purchases: ChartPurchase[];
  isLoading: boolean;
} {
  // Market ids repeat across deployments, so a Sepolia id must never reach the mainnet indexer.
  const indexed = hasBondIndexer(useBondChainId());
  const id = indexed ? marketId?.toString() : undefined;
  const { data, isLoading } = useQuery({
    queryKey: reserveBondKeys.purchases(id ?? ""),
    queryFn: async () =>
      (await fetchReservePurchases(id ? [id] : []))
        .map(toChartPurchase)
        .sort((a, b) => a.timeSec - b.timeSec),
    enabled: !!id,
    refetchInterval: 30_000,
  });
  return { purchases: (id && data) || [], isLoading: !!id && isLoading };
}

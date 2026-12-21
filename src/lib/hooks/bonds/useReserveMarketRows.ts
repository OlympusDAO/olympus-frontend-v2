import { useQuery } from "@tanstack/react-query";
import type { GetBondsMarkets200DataItem } from "@/generated/indexer";
import { hasBondIndexer } from "@/lib/bonds/chain";
import { fetchReserveMarketRows, reserveBondKeys } from "@/lib/hooks/bonds/reserveBondIndexer";
import { useBondChainId } from "@/lib/hooks/bonds/useBondChainId";

/** Indexed reserve bond markets (open and closed), newest first. */
export function useReserveMarketRows(): { rows: GetBondsMarkets200DataItem[]; isLoading: boolean } {
  const indexed = hasBondIndexer(useBondChainId());
  const { data, isLoading } = useQuery({
    queryKey: reserveBondKeys.markets,
    queryFn: fetchReserveMarketRows,
    staleTime: 60_000,
    enabled: indexed,
  });
  return { rows: (indexed && data) || [], isLoading: indexed && isLoading };
}

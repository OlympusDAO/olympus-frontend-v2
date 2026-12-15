import { useQuery } from "@tanstack/react-query";
import type { GetBondsMarkets200DataItem } from "@/generated/indexer";
import { fetchReserveMarketRows, reserveBondKeys } from "@/lib/hooks/bonds/reserveBondIndexer";

/** Indexed reserve bond markets (open and closed), newest first. */
export function useReserveMarketRows(): { rows: GetBondsMarkets200DataItem[]; isLoading: boolean } {
  const { data, isLoading } = useQuery({
    queryKey: reserveBondKeys.markets,
    queryFn: fetchReserveMarketRows,
    staleTime: 60_000,
  });
  return { rows: data ?? [], isLoading };
}

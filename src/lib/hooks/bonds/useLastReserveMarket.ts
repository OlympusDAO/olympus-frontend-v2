import { useQuery } from "@tanstack/react-query";
import type { Address } from "viem";
import { erc20Abi } from "viem";
import { useReadContract } from "wagmi";
import { hasBondIndexer } from "@/lib/bonds/chain";
import {
  type LastReserveMarket,
  fetchReserveMarketRows,
  fetchReservePurchases,
  marketEndedSec,
  reserveBondKeys,
  summarizeLastMarket,
  toChartPurchase,
} from "@/lib/hooks/bonds/reserveBondIndexer";
import { useBondChainId } from "@/lib/hooks/bonds/useBondChainId";

/**
 * The most recently ended reserve bond market, if any has run. Pass the live market ids:
 * when one ends with the page open, the key changes and the query looks again.
 */
export function useLastReserveMarket(liveMarketIds: readonly bigint[] = []): {
  market?: LastReserveMarket & { quoteSymbol?: string };
  isLoading: boolean;
} {
  const chainId = useBondChainId();
  const indexed = hasBondIndexer(chainId);
  const query = useQuery({
    queryKey: [...reserveBondKeys.markets, "last", liveMarketIds.map(String).join(",")],
    queryFn: async () => {
      // Markets run one after another, so the newest one that has ended is the last market.
      // Checking a few covers one that's still running alongside it.
      const newest = (await fetchReserveMarketRows())
        .sort((a, b) => Number(b.createdTimestamp) - Number(a.createdTimestamp))
        .slice(0, 3);
      const nowSec = Date.now() / 1000;
      for (const row of newest) {
        const purchases = (await fetchReservePurchases([row.marketId])).map(toChartPurchase);
        const endedSec = marketEndedSec(row, purchases, nowSec);
        if (endedSec === undefined) continue;
        return {
          ...summarizeLastMarket(row, purchases, endedSec),
          quoteToken: row.quoteToken as Address,
        };
      }
      return null;
    },
    staleTime: 60_000,
    enabled: indexed,
  });
  const data = indexed ? query.data : undefined;
  const { data: symbol } = useReadContract({
    address: data?.quoteToken,
    abi: erc20Abi,
    functionName: "symbol",
    chainId,
    query: { enabled: !!data?.quoteToken },
  });
  return {
    market: data ? { ...data, quoteSymbol: symbol as string | undefined } : undefined,
    isLoading: indexed && query.isLoading,
  };
}

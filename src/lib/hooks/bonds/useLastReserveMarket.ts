import { useQuery } from "@tanstack/react-query";
import type { Address } from "viem";
import { erc20Abi } from "viem";
import { mainnet } from "viem/chains";
import { useReadContract } from "wagmi";
import {
  type LastReserveMarket,
  fetchReserveMarketRows,
  fetchReservePurchases,
  reserveBondKeys,
  summarizeLastMarket,
  toChartPurchase,
} from "@/lib/hooks/bonds/reserveBondIndexer";

/** The most recently closed reserve bond market, if any has run. */
export function useLastReserveMarket(): {
  market?: LastReserveMarket & { quoteSymbol?: string };
  isLoading: boolean;
} {
  const { data, isLoading } = useQuery({
    queryKey: [...reserveBondKeys.markets, "last"],
    queryFn: async () => {
      const closed = (await fetchReserveMarketRows())
        .filter((m) => m.closedTimestamp)
        .sort((a, b) => Number(b.closedTimestamp) - Number(a.closedTimestamp));
      const last = closed[0];
      if (!last) return null;
      const purchases = (await fetchReservePurchases([last.marketId])).map(toChartPurchase);
      return { ...summarizeLastMarket(last, purchases), quoteToken: last.quoteToken as Address };
    },
    staleTime: 60_000,
  });
  const { data: symbol } = useReadContract({
    address: data?.quoteToken,
    abi: erc20Abi,
    functionName: "symbol",
    chainId: mainnet.id,
    query: { enabled: !!data?.quoteToken },
  });
  return {
    market: data ? { ...data, quoteSymbol: symbol as string | undefined } : undefined,
    isLoading,
  };
}

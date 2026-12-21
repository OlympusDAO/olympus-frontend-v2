import { publicMetricQuery } from "@/lib/hooks/liveness/publicMetricQuery";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getConvertibleDepositsBids, getConvertibleDepositsStatistics } from "@/generated/indexer";
import { conversionExposureQuery } from "@/lib/hooks/cds/useStatisticsData";
import { unwrap } from "@/lib/indexer/rows";

export interface CdStatistics {
  latestTickPrice: number;
  /** Deposits still in the protocol, net of principal borrowed back out. */
  totalDepositsUsd: number;
  activeBidsCount: number;
  /** Outstanding loan principal against pending redemptions. */
  borrowedAmount: number;
  annualInterestRate: number;
  isMarketActive: boolean;
  /** OHM minted if leverage unwinds and only unlevered positions convert. */
  supplyGrowthOhm: number;
}

export function useCdStatistics() {
  const queryClient = useQueryClient();

  return useQuery<CdStatistics>({
    ...publicMetricQuery(["cdStatistics"], 30_000, async () => {
      const thirtyDaysAgo = Math.floor(Date.now() / 1000) - 30 * 24 * 60 * 60;

      // Share net exposure with the CD metrics screen and start it alongside
      // the independent configuration and recent bids requests.
      const [exposure, statistics, bidRows] = await Promise.all([
        queryClient.fetchQuery(conversionExposureQuery),
        unwrap(getConvertibleDepositsStatistics()),
        unwrap(getConvertibleDepositsBids({ sinceTimestamp: String(thirtyDaysAgo), limit: 1000 })),
      ]);

      const annualInterestRate = statistics.redemptionConfig
        ? Number.parseFloat(statistics.redemptionConfig.interestRateDecimal) || 0
        : 0;

      const isMarketActive = statistics.auctioneerSnapshot
        ? Number.parseFloat(statistics.auctioneerSnapshot.targetDecimal) > 0
        : false;

      // Derived from positions and loans rather than the facility snapshot: the
      // snapshot's totalDeposited is emitted as a malformed negative decimal, and its
      // borrowedAmount tracks principal at origination rather than what is outstanding.
      return {
        latestTickPrice: bidRows.length ? parseFloat(bidRows[0].tickPriceDecimal) : 0,
        totalDepositsUsd: exposure.netDepositsUsd,
        activeBidsCount: bidRows.length,
        borrowedAmount: exposure.borrowedPrincipalUsd,
        annualInterestRate,
        isMarketActive,
        supplyGrowthOhm: exposure.netConvertibleOhm,
      };
    }),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
}

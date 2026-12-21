import { publicMetricQuery } from "@/lib/hooks/liveness/publicMetricQuery";
import { useQuery } from "@tanstack/react-query";
import { treasurySubgraphClient } from "@/lib/treasury-subgraph-client";
import { parseEnvioNumber } from "@/lib/utils/envio";

export interface TreasuryHistoryPoint {
  date: string;
  totalBackingPerOhm: number;
  liquidBackingPerOhm: number;
  ohmPrice: number;
  backedSupply: number;
}

const MAX_CHART_POINTS = 180;

function downsample(points: TreasuryHistoryPoint[], maxPoints = MAX_CHART_POINTS) {
  if (points.length <= maxPoints) return points;

  const sampled: TreasuryHistoryPoint[] = [];
  const lastIndex = points.length - 1;

  for (let i = 0; i < maxPoints; i++) {
    const sourceIndex = Math.round((i / (maxPoints - 1)) * lastIndex);
    sampled.push(points[sourceIndex]);
  }

  return sampled;
}

export function useTreasuryHistory(days = 7) {
  return useQuery<TreasuryHistoryPoint[]>({
    ...publicMetricQuery(["treasuryHistory", "treasury-subgraph", days], 300_000, async () => {
      const start = new Date(Date.now() - days * 86_400_000).toISOString().split("T")[0];
      const rows = (
        await treasurySubgraphClient.getDailyMetrics({
          start,
          autoPaginate: days > 365,
          includeRecords: true,
        })
      ).filter((r) => r.crossChainComplete);

      const points = rows.map((r) => {
        const backedSupply = parseEnvioNumber(r.ohmBackedSupply);
        if (!r.treasuryMarketValueRecords) {
          throw new Error("Treasury asset records are required to calculate total backing");
        }
        // OHM cannot back itself. Retain non-OHM LP assets and illiquid reserves.
        const treasuryMarketValue = Object.values(r.treasuryMarketValueRecords)
          .flat()
          .reduce((total, asset) => total + parseEnvioNumber(asset.valueExcludingOhm), 0);
        const totalBackingPerOhm = backedSupply > 0 ? treasuryMarketValue / backedSupply : 0;
        return {
          date: r.date,
          totalBackingPerOhm,
          liquidBackingPerOhm: parseEnvioNumber(r.treasuryLiquidBackingPerOhmBacked),
          ohmPrice: parseEnvioNumber(r.ohmPrice),
          backedSupply,
        };
      });

      return downsample(points);
    }),
    refetchInterval: 600_000,
  });
}

import { treasurySubgraphClient } from "@/lib/treasury-subgraph-client";
import { mapEnvioMetric } from "@/lib/utils/envio";
import { publicMetricQuery } from "@/lib/hooks/liveness/publicMetricQuery";

export function startDate(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

// Share the default overview request with current metrics and shorter windows.
// The daily API accepts 366 inclusive days without a bounds lookup.
export function dailyMetrics(days = 30) {
  const range = Math.max(30, days);
  const recent = range === 30;
  return {
    ...publicMetricQuery(
      ["dailyMetrics", "treasury-subgraph", range],
      recent ? 60_000 : 300_000,
      async () => {
        const rows = await treasurySubgraphClient.getDailyMetrics({
          start: startDate(range),
          autoPaginate: range > 365,
        });
        // The last point anchors both current metrics and historical changes.
        return rows.map(mapEnvioMetric).sort((a, b) => a.date.localeCompare(b.date));
      },
    ),
    refetchInterval: recent ? 120_000 : 600_000,
  };
}

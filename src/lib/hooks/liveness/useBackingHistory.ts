import { useQuery } from "@tanstack/react-query";
import { dailyMetrics, startDate } from "@/lib/hooks/liveness/dailyMetrics";

export interface BackingHistory {
  dataPoints: Array<{ date: string; backing: number; ohmPrice: number }>;
}

export function useBackingHistory(days = 90) {
  const start = startDate(days);
  return useQuery({
    ...dailyMetrics(days),
    select: (rows): BackingHistory => ({
      dataPoints: rows
        .filter(
          (r) => r.date >= start && r.crossChainComplete && r.treasuryLiquidBackingPerOhmBacked > 0,
        )
        .map((r) => ({
          date: r.date,
          backing: r.treasuryLiquidBackingPerOhmBacked,
          ohmPrice: r.ohmPrice,
        })),
    }),
  });
}

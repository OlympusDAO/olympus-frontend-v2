import { useQuery } from "@tanstack/react-query";
import { dailyMetrics } from "@/lib/hooks/liveness/dailyMetrics";

export interface GohmPriceHistory {
  dataPoints: Array<{ date: string; price: number }>;
}

export function useGohmPriceHistory() {
  return useQuery({
    ...dailyMetrics(),
    select: (rows): GohmPriceHistory => ({
      dataPoints: rows
        .filter((r) => r.gOhmPrice > 0)
        .map((r) => ({ date: r.date, price: r.gOhmPrice })),
    }),
  });
}

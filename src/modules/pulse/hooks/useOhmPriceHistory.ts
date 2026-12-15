import { useQuery } from "@tanstack/react-query";
import { dailyMetrics, startDate } from "@/lib/hooks/liveness/dailyMetrics";

export interface OhmPriceHistory {
  dataPoints: Array<{ date: string; price: number }>;
}

export function useOhmPriceHistory(days = 30) {
  const start = startDate(days);
  return useQuery({
    ...dailyMetrics(days),
    select: (rows): OhmPriceHistory => ({
      dataPoints: rows
        .filter((r) => r.date >= start && r.ohmPrice > 0)
        .map((r) => ({ date: r.date, price: r.ohmPrice })),
    }),
  });
}

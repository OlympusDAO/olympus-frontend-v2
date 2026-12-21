import { useQuery } from "@tanstack/react-query";
import { dailyMetrics } from "@/lib/hooks/liveness/dailyMetrics";

interface TreasuryMetrics {
  ohmTotalSupply: number;
  ohmCirculatingSupply: number;
  ohmBackedSupply: number;
  treasuryMarketValue: number;
  treasuryLiquidBacking: number;
  treasuryLiquidBackingPerOhmBacked: number;
  ohmPrice: number;
}

const EMPTY: TreasuryMetrics = {
  ohmTotalSupply: 0,
  ohmCirculatingSupply: 0,
  ohmBackedSupply: 0,
  treasuryMarketValue: 0,
  treasuryLiquidBacking: 0,
  treasuryLiquidBackingPerOhmBacked: 0,
  ohmPrice: 0,
};

export function useTreasuryMetrics() {
  return useQuery({
    ...dailyMetrics(),
    select: (rows): TreasuryMetrics => rows[rows.length - 1] ?? EMPTY,
  });
}

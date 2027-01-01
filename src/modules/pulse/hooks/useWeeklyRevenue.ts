import { useMemo } from "react";
import { useReserveYields } from "@/modules/pulse/hooks/useReserveYields";
import { useCoolerMetrics } from "@/modules/pulse/hooks/useCoolerMetrics";
import { useReserveBalances } from "@/modules/pulse/hooks/useReserveBalances";
import { useCdStatistics } from "@/modules/pulse/hooks/useCdStatistics";
import { COOLER_APR } from "@/lib/constants.ts";
import {
  estimateWeeklyVaultRevenue,
  getMellowVaultHoldings,
} from "@/modules/pulse/utils/mellow-holdings";

export interface RevenueSource {
  name: string;
  weeklyAmount: number;
  color: string;
}

export interface LpBreakdownItem {
  name: string;
  value: number;
  apy: number;
  weeklyAmount: number;
}

export interface WeeklyRevenue {
  totalWeekly: number;
  dailyRate: number;
  sources: RevenueSource[];
  lpBreakdown: LpBreakdownItem[];
  coverageComplete: boolean;
}

export function useWeeklyRevenue() {
  const { data: yields } = useReserveYields();
  const { data: cooler } = useCoolerMetrics();
  const { data: reserves } = useReserveBalances();
  const { data: cd } = useCdStatistics();

  return useMemo<WeeklyRevenue | undefined>(() => {
    if (!yields || !reserves) return undefined;

    // Use actual reserve balances from treasury subgraph
    const susdeWeekly = ((reserves.susdeValue || 0) * ((yields.susdeApy || 0) / 100)) / 52;
    const susdsWeekly = ((reserves.susdsValue || 0) * ((yields.susdsApy || 0) / 100)) / 52;
    const coolerWeekly = cooler ? ((cooler.totalBorrowed || 0) * COOLER_APR) / 52 : 0;
    // CD borrow interest: borrowedAmount * annualRate / 52
    const cdBorrowWeekly = cd ? ((cd.borrowedAmount || 0) * (cd.annualInterestRate || 0)) / 52 : 0;
    // LP fees: sum (position value * DeFiLlama fee APY) for each LP
    let lpFeesWeekly = 0;
    const lpBreakdown: LpBreakdownItem[] = [];
    if (reserves.lpPositions && yields.lpApys) {
      for (const lp of reserves.lpPositions) {
        const apy = yields.lpApys[lp.name] || 0;
        const weekly = ((lp.value || 0) * (apy / 100)) / 52;
        lpFeesWeekly += weekly;
        lpBreakdown.push({
          name: lp.name,
          value: lp.value,
          apy,
          weeklyAmount: weekly,
        });
      }
      lpBreakdown.sort((a, b) => b.weeklyAmount - a.weeklyAmount);
    }

    const mellowHoldings = getMellowVaultHoldings(reserves.holdings);
    const mellowSources: RevenueSource[] = [];
    let mellowWeekly = 0;
    let coverageComplete = true;
    for (const [id, name, color] of [
      ["musdep", "MUSDep Yield", "var(--teal)"],
      ["rusdg", "rUSDG Yield", "var(--cyan)"],
    ] as const) {
      const value = mellowHoldings[id];
      if (value <= 0) continue;
      const rate = yields.mellowVaultRates?.[id];
      if (!rate) {
        coverageComplete = false;
        continue;
      }
      const weeklyAmount = estimateWeeklyVaultRevenue(value, rate.apy);
      mellowWeekly += weeklyAmount;
      mellowSources.push({ name, weeklyAmount, color });
    }

    const totalWeekly =
      susdeWeekly + susdsWeekly + coolerWeekly + cdBorrowWeekly + lpFeesWeekly + mellowWeekly;

    const sources: RevenueSource[] = [
      {
        name: "sUSDe Yield",
        weeklyAmount: susdeWeekly,
        color: "var(--blue)",
      },
      {
        name: "sUSDS Yield",
        weeklyAmount: susdsWeekly,
        color: "var(--purple)",
      },
      {
        name: "Cooler Interest",
        weeklyAmount: coolerWeekly,
        color: "var(--green)",
      },
      {
        name: "CD Borrow Interest",
        weeklyAmount: cdBorrowWeekly,
        color: "var(--orange)",
      },
      {
        name: "LP Fees",
        weeklyAmount: lpFeesWeekly,
        color: "var(--yellow)",
      },
      ...mellowSources,
    ].sort((a, b) => b.weeklyAmount - a.weeklyAmount);

    return {
      totalWeekly,
      dailyRate: totalWeekly / 7,
      sources,
      lpBreakdown,
      coverageComplete,
    };
  }, [yields, cooler, reserves, cd]);
}

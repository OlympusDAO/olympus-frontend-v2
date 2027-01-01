import { publicMetricQuery } from "@/lib/hooks/liveness/publicMetricQuery";
import { treasurySubgraphClient } from "@/lib/treasury-subgraph-client";
import { useQuery } from "@tanstack/react-query";
import { filterLatestSnapshotPerChain, parseEnvioNumber } from "@/lib/utils/envio";

export interface LpPosition {
  name: string;
  blockchain: string;
  value: number;
  valueExcludingOhm: number;
}

export interface ReserveHolding {
  token: string;
  blockchain: string;
  category: string;
  address?: string;
  balance: number;
  value: number;
  isLiquid: boolean;
  backingContribution: number;
}

interface ReserveBalances {
  susdeValue: number;
  susdsValue: number;
  lpPositions: LpPosition[];
  holdings: ReserveHolding[];
}

// 30 days — cross-chain indexer lag can leave a pool stale for >1 week
// (e.g. Arbitrum), so a yesterday-only window drops live positions.
const LOOKBACK_DAYS = 30;

function getDisplayTokenName(token: string): string {
  if (token.startsWith("USDS - Borrowed Through Cooler Loans"))
    return "Cooler Loan USDS Receivables";
  if (token.startsWith("DAI - Borrowed Through Cooler Loans")) return "Cooler Loan DAI Receivables";
  return token;
}

export function useReserveBalances() {
  return useQuery<ReserveBalances>({
    ...publicMetricQuery(["reserveBalances", "pulse", "treasury-subgraph"], 30_000, async () => {
      const startDate = new Date(Date.now() - LOOKBACK_DAYS * 86_400_000)
        .toISOString()
        .split("T")[0];

      const raw = await treasurySubgraphClient.getDailyTreasuryAssets({ start: startDate });
      const latestSnapshotRecords = filterLatestSnapshotPerChain(raw);

      const holdingAgg = new Map<string, ReserveHolding>();
      const lpAgg = new Map<string, LpPosition>();

      for (const rec of latestSnapshotRecords) {
        const value = parseEnvioNumber(rec.value);
        const balance = parseEnvioNumber(rec.balance);
        const valueExcludingOhm = parseEnvioNumber(rec.valueExcludingOhm);
        const backingContribution = rec.isLiquid ? valueExcludingOhm : 0;
        const token = getDisplayTokenName(rec.token);
        const address = (rec as typeof rec & { tokenAddress?: string }).tokenAddress;
        const holdingKey = `${token}|${rec.blockchain}|${rec.category}|${address?.toLowerCase() ?? ""}`;
        const existingHolding = holdingAgg.get(holdingKey);

        if (existingHolding) {
          existingHolding.balance += balance;
          existingHolding.value += value;
          existingHolding.isLiquid ||= rec.isLiquid;
          existingHolding.backingContribution += backingContribution;
        } else {
          holdingAgg.set(holdingKey, {
            token,
            blockchain: rec.blockchain,
            category: rec.category,
            address,
            balance,
            value,
            isLiquid: rec.isLiquid,
            backingContribution,
          });
        }

        if (rec.category === "Protocol-Owned Liquidity") {
          const lpKey = `${rec.token}|${rec.blockchain}`;
          const existingLp = lpAgg.get(lpKey);

          if (existingLp) {
            existingLp.value += value;
            existingLp.valueExcludingOhm += valueExcludingOhm;
          } else {
            lpAgg.set(lpKey, {
              name: rec.token,
              blockchain: rec.blockchain,
              value,
              valueExcludingOhm,
            });
          }
        }
      }

      const holdings = Array.from(holdingAgg.values()).filter((h) => h.value > 1);
      let susdeValue = 0;
      let susdsValue = 0;
      for (const h of holdings) {
        const name = h.token.toLowerCase();
        if (name === "staked usde (susde)") susdeValue += h.value;
        else if (name === "savings usds (susds)") susdsValue += h.value;
      }
      const lpPositions = Array.from(lpAgg.values())
        .filter((p) => p.value > 1000)
        .sort((a, b) => b.value - a.value);

      return { susdeValue, susdsValue, lpPositions, holdings };
    }),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
}

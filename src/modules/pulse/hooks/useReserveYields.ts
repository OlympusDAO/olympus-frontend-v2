import { publicMetricQuery } from "@/lib/hooks/liveness/publicMetricQuery";
import { useQuery } from "@tanstack/react-query";
import { DEFILLAMA_YIELDS_URL, DEFILLAMA_POOLS, LP_POOL_MAP } from "@/lib/constants";
import {
  fetchMellowVaultRates,
  type MellowVaultRates,
} from "@/modules/pulse/utils/mellow-holdings";

export interface ReserveYields {
  susdeApy: number;
  susdsApy: number;
  lpApys: Record<string, number>; // tokenRecord name → fee APY %
  mellowVaultRates: MellowVaultRates;
}

async function fetchPoolApy(poolId: string): Promise<number> {
  try {
    const response = await fetch(`${DEFILLAMA_YIELDS_URL}/chart/${poolId}`);
    if (!response.ok) return 0;
    const data = await response.json();
    const latest = data?.data?.[data.data.length - 1];
    return latest?.apy ?? 0;
  } catch {
    return 0;
  }
}

async function fetchLpApys(): Promise<Record<string, number>> {
  try {
    const response = await fetch(`${DEFILLAMA_YIELDS_URL}/pools`);
    if (!response.ok) return {};
    const data = await response.json();
    const pools: Array<{ pool: string; apyBase: number | null }> = data?.data ?? [];
    const poolApyMap = new Map<string, number>();
    for (const pool of pools) poolApyMap.set(pool.pool, pool.apyBase ?? 0);
    const result: Record<string, number> = {};
    for (const [tokenName, poolId] of Object.entries(LP_POOL_MAP)) {
      const apy = poolApyMap.get(poolId);
      if (apy !== undefined) result[tokenName] = apy;
    }
    return result;
  } catch {
    return {};
  }
}

export function useReserveYields() {
  return useQuery<ReserveYields>({
    ...publicMetricQuery(["reserveYields"], 30_000, async () => {
      const [susdeApy, susdsApy, lpApys, mellowVaultRates] = await Promise.all([
        fetchPoolApy(DEFILLAMA_POOLS.SUSDE),
        fetchPoolApy(DEFILLAMA_POOLS.SUSDS),
        fetchLpApys(),
        fetchMellowVaultRates(),
      ]);
      return { susdeApy, susdsApy, lpApys, mellowVaultRates };
    }),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
}

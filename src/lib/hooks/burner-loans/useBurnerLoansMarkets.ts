import { useMemo } from "react";
import { erc20Abi, type Address } from "viem";
import { useReadContract, useReadContracts } from "wagmi";
import BurnerLoansCoreAbi from "@/abis/BurnerLoansCore";
import BurnerLoansConfigAbi from "@/abis/BurnerLoansConfig";
import BurnerLoansInventoryAbi from "@/abis/BurnerLoansInventory";
import BurnerLoansLensAbi from "@/abis/BurnerLoansLens";
import BurnerLoansRiskAbi from "@/abis/BurnerLoansRisk";
import type { IconName } from "@/components/icon";
import { TOKENS } from "@/lib/tokens";
import { useBurnerLoansContracts } from "./useBurnerLoansContracts";
import type { PriceSnapshot, RiskParams } from "./burner-math";

export type AssetConfig = {
  originationsEnabled: boolean;
  withdrawAsShares: boolean;
  collateralDecimals: number;
  maxLtvBps: number;
  backingMultiplierBps: number;
  keeperRewardBps: number;
  termLength: number;
  maxMaturityHorizon: number;
  debtCap: bigint;
  maxKeeperReward: bigint;
};

export type FeeConfig = {
  baseFeeBps: number;
  kinkBps: number;
  preKinkSlopeBps: number;
  postKinkSlopeBps: number;
};

export type BurnerMarket = {
  asset: Address;
  symbol: string;
  decimals: number;
  icon?: IconName;
  config: AssetConfig;
  feeConfig?: FeeConfig;
  risk: RiskParams;
  /** OHM principal outstanding in this market. */
  principalOhm: bigint;
  /** OHM this market can still lend before its own cap. */
  marketRoomOhm: bigint;
  borrowerCount?: bigint;
  /** Undefined when PRICE or the backing oracle can't quote right now. */
  prices?: PriceSnapshot;
};

const REFRESH = { refetchInterval: 30_000 } as const;

function tokenMeta(asset: Address) {
  const match = Object.values(TOKENS).find((t) =>
    Object.values(t.addresses).some((a) => a?.toLowerCase() === asset.toLowerCase()),
  );
  return match ? { symbol: match.symbol, decimals: match.decimals, icon: match.icon } : undefined;
}

/**
 * Every registered Burner Loans market plus the facility-wide OHM capacity. Markets come
 * from Core's append-only asset registry, so a second collateral needs no frontend change.
 */
export function useBurnerLoansMarkets() {
  const { core, config, inventory, lens, risk, isDeployed } = useBurnerLoansContracts();

  const { data: assetCount, isLoading: countLoading } = useReadContract({
    address: core,
    abi: BurnerLoansCoreAbi,
    functionName: "getAssetCount",
    query: { enabled: isDeployed, ...REFRESH },
  });

  const count = Number(assetCount ?? 0n);
  const { data: assetResults, isLoading: assetsLoading } = useReadContracts({
    contracts: Array.from({ length: count }, (_, i) => ({
      address: core,
      abi: BurnerLoansCoreAbi,
      functionName: "getAssetAt" as const,
      args: [BigInt(i)] as const,
    })),
    query: { enabled: isDeployed && count > 0 },
  });

  const assets = useMemo(
    () =>
      (assetResults ?? [])
        .map((r) => (r.status === "success" ? (r.result as Address) : undefined))
        .filter((a): a is Address => !!a),
    [assetResults],
  );

  const perAsset = assets.flatMap((asset) => [
    {
      address: config,
      abi: BurnerLoansConfigAbi,
      functionName: "getAssetConfig" as const,
      args: [asset] as const,
    },
    {
      address: config,
      abi: BurnerLoansConfigAbi,
      functionName: "getAssetFeeConfig" as const,
      args: [asset] as const,
    },
    {
      address: lens,
      abi: BurnerLoansLensAbi,
      functionName: "assetActiveDebtOhm" as const,
      args: [asset] as const,
    },
    {
      address: lens,
      abi: BurnerLoansLensAbi,
      functionName: "getActiveBorrowerCount" as const,
      args: [asset] as const,
    },
    {
      address: risk,
      abi: BurnerLoansRiskAbi,
      functionName: "snapshot" as const,
      args: [asset] as const,
    },
    { address: asset, abi: erc20Abi, functionName: "symbol" as const },
  ]);
  const PER = 6;

  const {
    data: marketResults,
    isLoading: marketsLoading,
    refetch,
  } = useReadContracts({
    contracts: [
      { address: inventory, abi: BurnerLoansInventoryAbi, functionName: "availableCapacity" },
      { address: inventory, abi: BurnerLoansInventoryAbi, functionName: "globalDebtCapOhm" },
      { address: core, abi: BurnerLoansCoreAbi, functionName: "totalActiveDebtOhm" },
      ...perAsset,
    ],
    query: { enabled: isDeployed && assets.length > 0, ...REFRESH },
  });

  const result = useMemo(() => {
    if (!marketResults) return undefined;
    const ok = <T>(i: number) =>
      marketResults[i]?.status === "success" ? (marketResults[i].result as T) : undefined;

    const markets: BurnerMarket[] = [];
    assets.forEach((asset, index) => {
      const base = 3 + index * PER;
      const cfg = ok<AssetConfig>(base);
      if (!cfg) return;
      const principalOhm = ok<bigint>(base + 2) ?? 0n;
      const snapshot = ok<PriceSnapshot>(base + 4);
      const meta = tokenMeta(asset);
      const decimals = Number(cfg.collateralDecimals);
      markets.push({
        asset,
        symbol: meta?.symbol ?? ok<string>(base + 5) ?? "Collateral",
        decimals,
        icon: meta?.icon,
        config: {
          ...cfg,
          collateralDecimals: decimals,
          maxLtvBps: Number(cfg.maxLtvBps),
          backingMultiplierBps: Number(cfg.backingMultiplierBps),
          keeperRewardBps: Number(cfg.keeperRewardBps),
          termLength: Number(cfg.termLength),
          maxMaturityHorizon: Number(cfg.maxMaturityHorizon),
        },
        feeConfig: ok<FeeConfig>(base + 1),
        risk: {
          maxLtvBps: Number(cfg.maxLtvBps),
          backingMultiplierBps: Number(cfg.backingMultiplierBps),
          collateralDecimals: decimals,
        },
        principalOhm,
        marketRoomOhm: cfg.debtCap > principalOhm ? cfg.debtCap - principalOhm : 0n,
        borrowerCount: ok<bigint>(base + 3),
        prices:
          snapshot && snapshot.ohmUsdPrice > 0n
            ? {
                ohmUsdPrice: snapshot.ohmUsdPrice,
                collateralUsdPrice: snapshot.collateralUsdPrice,
                backingPerOhmUsd: snapshot.backingPerOhmUsd,
              }
            : undefined,
      });
    });

    return {
      markets,
      availableCapacityOhm: ok<bigint>(0),
      globalDebtCapOhm: ok<bigint>(1),
      totalActiveDebtOhm: ok<bigint>(2),
    };
  }, [marketResults, assets]);

  return {
    isDeployed,
    isLoading: countLoading || assetsLoading || marketsLoading,
    markets: result?.markets ?? [],
    availableCapacityOhm: result?.availableCapacityOhm,
    globalDebtCapOhm: result?.globalDebtCapOhm,
    totalActiveDebtOhm: result?.totalActiveDebtOhm,
    refetch,
  };
}

/** OHM a borrower can still draw from a market: the smaller of market and facility room. */
export function marketBorrowRoom(market: BurnerMarket, availableCapacityOhm?: bigint): bigint {
  if (availableCapacityOhm === undefined) return market.marketRoomOhm;
  return market.marketRoomOhm < availableCapacityOhm ? market.marketRoomOhm : availableCapacityOhm;
}

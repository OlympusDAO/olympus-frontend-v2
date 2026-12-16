import { useMemo } from "react";
import type { Address } from "viem";
import { useAccount, useReadContracts } from "wagmi";
import BurnerLoansLensAbi from "@/abis/BurnerLoansLens";
import { useBurnerLoansContracts } from "./useBurnerLoansContracts";
import type { BurnerMarket } from "./useBurnerLoansMarkets";
import { healthFactor, liquidationOhmPrice } from "./burner-math";

export type BurnerPosition = {
  market: BurnerMarket;
  collateral: bigint;
  debtOhm: bigint;
  /** Unix seconds; 0 when there is no debt episode. */
  maturity: number;
  lastBorrowBlock: bigint;
  /** Lens.maxBorrow: extra OHM allowed by health, market cap and Inventory. */
  maxBorrowOhm?: bigint;
  /** Lens.maxWithdraw: collateral above the health requirement, raw units. */
  maxWithdraw?: bigint;
  maxExtensionTerms?: number;
  maxExtensionMaturity?: number;
  /** Health factor in WAD from the current price snapshot; undefined without debt. */
  health?: bigint;
  liquidation?: { price: bigint; belowBackingFloor: boolean };
  hasLoan: boolean;
};

/** The connected wallet's position in every Burner Loans market (one per collateral). */
export function useBurnerLoansPositions(markets: BurnerMarket[], borrower?: Address) {
  const { address: account } = useAccount();
  const who = borrower ?? account;
  const { lens } = useBurnerLoansContracts();
  const PER = 4;

  const { data, isLoading, refetch } = useReadContracts({
    contracts: markets.flatMap((m) => [
      {
        address: lens,
        abi: BurnerLoansLensAbi,
        functionName: "getPosition" as const,
        args: [m.asset, who!] as const,
      },
      {
        address: lens,
        abi: BurnerLoansLensAbi,
        functionName: "maxBorrow" as const,
        args: [m.asset, who!] as const,
      },
      {
        address: lens,
        abi: BurnerLoansLensAbi,
        functionName: "maxWithdraw" as const,
        args: [m.asset, who!] as const,
      },
      {
        address: lens,
        abi: BurnerLoansLensAbi,
        functionName: "maxExtensions" as const,
        args: [m.asset, who!] as const,
      },
    ]),
    query: { enabled: !!lens && !!who && markets.length > 0, refetchInterval: 30_000 },
  });

  const positions = useMemo<BurnerPosition[]>(() => {
    if (!data) return [];
    return markets.map((market, i) => {
      const at = (k: number) =>
        data[i * PER + k]?.status === "success" ? data[i * PER + k].result : undefined;
      const pos = at(0) as
        | {
            depositedCollateral: bigint;
            debtOhm: bigint;
            maturity: number;
            lastBorrowBlock: number;
          }
        | undefined;
      const ext = at(3) as readonly [number, number] | undefined;
      const collateral = pos?.depositedCollateral ?? 0n;
      const debtOhm = pos?.debtOhm ?? 0n;
      const prices = market.prices;
      return {
        market,
        collateral,
        debtOhm,
        maturity: Number(pos?.maturity ?? 0),
        lastBorrowBlock: BigInt(pos?.lastBorrowBlock ?? 0),
        maxBorrowOhm: at(1) as bigint | undefined,
        maxWithdraw: at(2) as bigint | undefined,
        maxExtensionTerms: ext ? Number(ext[0]) : undefined,
        maxExtensionMaturity: ext ? Number(ext[1]) : undefined,
        health: prices ? healthFactor(collateral, debtOhm, prices, market.risk) : undefined,
        liquidation: prices
          ? liquidationOhmPrice(collateral, debtOhm, prices, market.risk)
          : undefined,
        hasLoan: collateral > 0n || debtOhm > 0n,
      };
    });
  }, [data, markets]);

  return { positions, isLoading, refetch };
}

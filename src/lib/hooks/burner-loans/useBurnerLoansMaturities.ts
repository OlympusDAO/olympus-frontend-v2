import { useMemo } from "react";
import type { Address } from "viem";
import { useReadContracts } from "wagmi";
import BurnerLoansLensAbi from "@/abis/BurnerLoansLens";
import { useBurnerLoansContracts } from "./useBurnerLoansContracts";
import type { BurnerMarket } from "./useBurnerLoansMarkets";

export type OpenLoan = {
  asset: Address;
  borrower: Address;
  debtOhm: bigint;
  collateral: bigint;
  maturity: number;
};

/**
 * Every open loan, read from Lens's active-borrower lists. Fine for launch-sized books;
 * the protocol indexer's maturities route replaces this once it exists.
 */
export function useBurnerLoansOpenLoans(markets: BurnerMarket[]) {
  const { lens } = useBurnerLoansContracts();

  const { data: lists } = useReadContracts({
    contracts: markets.map((m) => ({
      address: lens,
      abi: BurnerLoansLensAbi,
      functionName: "getActiveBorrowers" as const,
      args: [m.asset] as const,
    })),
    query: { enabled: !!lens && markets.length > 0, refetchInterval: 60_000 },
  });

  const pairs = useMemo(
    () =>
      markets.flatMap((m, i) => {
        const r = lists?.[i];
        const borrowers = r?.status === "success" ? (r.result as readonly Address[]) : [];
        return borrowers.map((borrower) => ({ asset: m.asset, borrower }));
      }),
    [markets, lists],
  );

  const { data: positions, isLoading } = useReadContracts({
    contracts: pairs.map((p) => ({
      address: lens,
      abi: BurnerLoansLensAbi,
      functionName: "getPosition" as const,
      args: [p.asset, p.borrower] as const,
    })),
    query: { enabled: !!lens && pairs.length > 0, refetchInterval: 60_000 },
  });

  const loans = useMemo<OpenLoan[]>(
    () =>
      pairs.flatMap((p, i) => {
        const r = positions?.[i];
        if (r?.status !== "success") return [];
        const pos = r.result as { depositedCollateral: bigint; debtOhm: bigint; maturity: number };
        if (pos.debtOhm === 0n) return [];
        return [
          {
            ...p,
            debtOhm: pos.debtOhm,
            collateral: pos.depositedCollateral,
            maturity: Number(pos.maturity),
          },
        ];
      }),
    [pairs, positions],
  );

  return { loans, isLoading: isLoading && pairs.length > 0 };
}

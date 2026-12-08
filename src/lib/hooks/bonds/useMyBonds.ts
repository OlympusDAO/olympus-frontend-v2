import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { type Address, formatUnits } from "viem";
import { mainnet } from "viem/chains";
import { useReadContract } from "wagmi";
import BondFixedTermTellerABI from "@/abis/BondFixedTermTeller";
import { bondTokenId } from "@/lib/bonds/bond-math";
import { ContractName, getContractAddress } from "@/lib/contracts";
import {
  fetchReserveMarketRows,
  fetchReservePurchases,
  reserveBondKeys,
} from "@/lib/hooks/bonds/reserveBondIndexer";
import { TOKENS, TokenName, getTokenAddress } from "@/lib/tokens";

export type MyBond = {
  tokenId: bigint;
  expirySec: number;
  amountOhm: number;
  amountRaw: bigint;
  claimable: boolean;
};

const OHM_DECIMALS = TOKENS[TokenName.OHM].decimals;

/** Record a claim date from a purchase the indexer may not have yet. */
export function addPendingBondExpiry(
  queryClient: ReturnType<typeof useQueryClient>,
  address: Address | undefined,
  expirySec: number,
) {
  queryClient.setQueryData<number[]>(reserveBondKeys.pending(address), (prev = []) =>
    prev.includes(expirySec) ? prev : [...prev, expirySec],
  );
}

export function useMyBonds(address?: Address): {
  bonds: MyBond[];
  claimableOhm: number;
  vestingOhm: number;
  isLoading: boolean;
  addPending(expirySec: number): void;
  refetch(): void;
} {
  const queryClient = useQueryClient();
  const teller = getContractAddress(ContractName.BOND_FIXED_TERM_TELLER, mainnet.id);
  const ohm = getTokenAddress(TokenName.OHM, mainnet.id);

  const expiries = useQuery({
    queryKey: [...reserveBondKeys.markets, "expiries"],
    queryFn: async () => {
      const markets = await fetchReserveMarketRows();
      const purchases = await fetchReservePurchases(markets.map((m) => m.marketId));
      return [...new Set(purchases.map((p) => Math.round(Number(p.expiryTimestamp) / 1000)))];
    },
    enabled: !!address,
    refetchInterval: 60_000,
  });

  const pending = useQuery<number[]>({
    queryKey: reserveBondKeys.pending(address),
    queryFn: () => queryClient.getQueryData<number[]>(reserveBondKeys.pending(address)) ?? [],
    initialData: [],
    staleTime: Number.POSITIVE_INFINITY,
    enabled: !!address,
  });

  const allExpiries = useMemo(
    () => [...new Set([...(expiries.data ?? []), ...(pending.data ?? [])])].sort((a, b) => a - b),
    [expiries.data, pending.data],
  );
  const tokenIds = useMemo(
    () => (ohm ? allExpiries.map((e) => bondTokenId(ohm, e)) : []),
    [allExpiries, ohm],
  );

  const balances = useReadContract({
    address: teller,
    abi: BondFixedTermTellerABI,
    functionName: "balanceOfBatch",
    args: address ? [tokenIds.map(() => address), tokenIds] : undefined,
    chainId: mainnet.id,
    query: { enabled: !!address && !!teller && tokenIds.length > 0, refetchInterval: 30_000 },
  });

  const held = useMemo(() => {
    const raw = balances.data as readonly bigint[] | undefined;
    if (!raw || raw.length !== tokenIds.length) return [];
    return allExpiries.flatMap((expirySec, i) =>
      raw[i] > 0n ? [{ tokenId: tokenIds[i], expirySec, amountRaw: raw[i] }] : [],
    );
  }, [balances.data, allExpiries, tokenIds]);

  // Claimability depends on the clock, not just the data: re-check it every render,
  // and tick so a page left open flips a bond to claimable when its date passes.
  const [, setTick] = useState(0);
  useEffect(() => {
    if (held.length === 0) return;
    const id = setInterval(() => setTick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, [held.length]);
  const nowSec = Date.now() / 1000;
  const bonds: MyBond[] = held.map((b) => ({
    ...b,
    amountOhm: Number(formatUnits(b.amountRaw, OHM_DECIMALS)),
    claimable: b.expirySec <= nowSec,
  }));

  const addPending = useCallback(
    (expirySec: number) => addPendingBondExpiry(queryClient, address, expirySec),
    [queryClient, address],
  );

  return {
    bonds,
    claimableOhm: bonds.filter((b) => b.claimable).reduce((s, b) => s + b.amountOhm, 0),
    vestingOhm: bonds.filter((b) => !b.claimable).reduce((s, b) => s + b.amountOhm, 0),
    isLoading: !!address && (expiries.isLoading || (tokenIds.length > 0 && balances.isLoading)),
    addPending,
    refetch: () => {
      expiries.refetch();
      balances.refetch?.();
    },
  };
}

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { type Address, formatUnits } from "viem";
import { useReadContract } from "wagmi";
import BondFixedTermTellerABI from "@/abis/BondFixedTermTeller";
import { bondTokenId, recentClaimDates } from "@/lib/bonds/bond-math";
import { hasBondIndexer } from "@/lib/bonds/chain";
import { ContractName, getContractAddress } from "@/lib/contracts";
import {
  fetchReserveMarketRows,
  fetchReservePurchases,
  reserveBondKeys,
} from "@/lib/hooks/bonds/reserveBondIndexer";
import { useBondChainId } from "@/lib/hooks/bonds/useBondChainId";
import { TOKENS, TokenName, getTokenAddress } from "@/lib/tokens";

export type MyBond = {
  tokenId: bigint;
  expirySec: number;
  amountOhm: number;
  amountRaw: bigint;
  claimable: boolean;
};

const OHM_DECIMALS = TOKENS[TokenName.OHM].decimals;
/** Without the indexer, check every claim date in this window instead. */
const UNINDEXED_DAYS_BACK = 90;
const UNINDEXED_DAYS_AHEAD = 30;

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
  const chainId = useBondChainId();
  const indexed = hasBondIndexer(chainId);
  const teller = getContractAddress(ContractName.BOND_FIXED_TERM_TELLER, chainId);
  const ohm = getTokenAddress(TokenName.OHM, chainId);

  const expiries = useQuery({
    queryKey: [...reserveBondKeys.markets, "expiries"],
    queryFn: async () => {
      const markets = await fetchReserveMarketRows();
      const purchases = await fetchReservePurchases(markets.map((m) => m.marketId));
      return [...new Set(purchases.map((p) => Math.round(Number(p.expiryTimestamp) / 1000)))];
    },
    enabled: !!address && indexed,
    refetchInterval: 60_000,
  });
  // Fixed for the session: the window only has to cover bonds bought before it ends.
  const [unindexedDates] = useState(() =>
    recentClaimDates(Date.now() / 1000, UNINDEXED_DAYS_BACK, UNINDEXED_DAYS_AHEAD),
  );

  const pending = useQuery<number[]>({
    queryKey: reserveBondKeys.pending(address),
    queryFn: () => queryClient.getQueryData<number[]>(reserveBondKeys.pending(address)) ?? [],
    initialData: [],
    staleTime: Number.POSITIVE_INFINITY,
    enabled: !!address,
  });

  const known = indexed ? expiries.data : unindexedDates;
  const allExpiries = useMemo(
    () => [...new Set([...(known ?? []), ...(pending.data ?? [])])].sort((a, b) => a - b),
    [known, pending.data],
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
    chainId,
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
    isLoading:
      !!address && ((indexed && expiries.isLoading) || (tokenIds.length > 0 && balances.isLoading)),
    addPending,
    refetch: () => {
      if (indexed) expiries.refetch();
      balances.refetch?.();
    },
  };
}

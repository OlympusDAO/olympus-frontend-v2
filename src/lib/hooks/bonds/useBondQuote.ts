import { useEffect, useState } from "react";
import { mainnet } from "viem/chains";
import { useReadContract } from "wagmi";
import BondAggregatorABI from "@/abis/BondAggregator";
import { ContractName, getContractAddress } from "@/lib/contracts";
import type { ReserveBondMarket } from "@/lib/hooks/bonds/useReserveBondMarkets";

const DEBOUNCE_MS = 300;

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

/** OHM (raw, 9 decimals) a purchase of `amountInRaw` quote tokens pays out right now. */
export function useBondQuote(
  market?: ReserveBondMarket,
  amountInRaw?: bigint,
): { payoutRaw?: bigint; isLoading: boolean } {
  const aggregator = getContractAddress(ContractName.BOND_AGGREGATOR, mainnet.id);
  const referrer = getContractAddress(ContractName.DAO_TREASURY, mainnet.id);
  const amount = useDebounced(amountInRaw, DEBOUNCE_MS);
  const enabled = !!aggregator && !!referrer && !!market && amount !== undefined && amount > 0n;
  const { data, isLoading, error } = useReadContract({
    address: aggregator,
    abi: BondAggregatorABI,
    functionName: "payoutFor",
    args: enabled && market && referrer ? [amount, market.id, referrer] : undefined,
    chainId: mainnet.id,
    query: { enabled, refetchInterval: 12_000 },
  });
  const stale = amount !== amountInRaw;
  return {
    payoutRaw: enabled && !stale && !error ? (data as bigint | undefined) : undefined,
    isLoading: stale || (enabled && isLoading),
  };
}

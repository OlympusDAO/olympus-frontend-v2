import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Abi } from "viem";
import { useAccount, usePublicClient } from "wagmi";
import BondAggregatorABI from "@/abis/BondAggregator";
import BondFixedTermSDAABI from "@/abis/BondFixedTermSDA";
import BondFixedTermTellerABI from "@/abis/BondFixedTermTeller";
import { claimDate, minAmountOut } from "@/lib/bonds/bond-math";
import { ContractName, getContractAddress } from "@/lib/contracts";
import { reserveBondKeys } from "@/lib/hooks/bonds/reserveBondIndexer";
import { useBondChainId } from "@/lib/hooks/bonds/useBondChainId";
import { addPendingBondExpiry, type MyBond } from "@/lib/hooks/bonds/useMyBonds";
import type { ReserveBondMarket } from "@/lib/hooks/bonds/useReserveBondMarkets";
import { useContractWriteFlow } from "@/lib/hooks/useContractWriteFlow";
import { useTokenAllowance } from "@/lib/hooks/useTokenAllowance.tsx";
import { useTokenApproval } from "@/lib/hooks/useTokenApproval.tsx";

// A purchase can revert in the auctioneer, and the Teller's ABI doesn't list those errors.
export const BOND_PURCHASE_ABI = [
  ...BondFixedTermTellerABI,
  ...BondFixedTermSDAABI.filter((item) => item.type === "error"),
];

export type BondErrorKind = "price-moved" | "market-closed" | "rejected" | "unknown";

/** Map a wallet or contract error onto what the purchase card can explain. */
export function bondErrorKind(error: unknown): BondErrorKind {
  const text = [
    (error as { shortMessage?: string })?.shortMessage,
    (error as { message?: string })?.message,
    (error as { name?: string })?.name,
  ]
    .filter(Boolean)
    .join(" ");
  if (/Auctioneer_AmountLessThanMinimum/.test(text)) return "price-moved";
  if (/Auctioneer_(MarketConcluded|NotEnoughCapacity|MaxPayoutExceeded)/.test(text)) {
    return "market-closed";
  }
  if (/user rejected|user denied|UserRejectedRequestError/i.test(text)) return "rejected";
  return "unknown";
}

export function usePurchaseBond(market?: ReserveBondMarket): {
  needsApproval(amountRaw: bigint): boolean;
  approve(amountRaw: bigint): void;
  purchase(args: { amountRaw: bigint; quotePayoutRaw: bigint }): Promise<void>;
  status: "idle" | "approving" | "confirming" | "success" | "error";
  error?: BondErrorKind;
  hash?: `0x${string}`;
  reset(): void;
} {
  const CHAIN = useBondChainId();
  const queryClient = useQueryClient();
  const { address: account } = useAccount();
  const publicClient = usePublicClient({ chainId: CHAIN });
  const aggregator = getContractAddress(ContractName.BOND_AGGREGATOR, CHAIN);
  const teller = getContractAddress(ContractName.BOND_FIXED_TERM_TELLER, CHAIN);
  const referrer = getContractAddress(ContractName.DAO_TREASURY, CHAIN);
  const quoteToken = market?.quoteToken.address;

  const { allowance, queryKey: allowanceKey } = useTokenAllowance(
    quoteToken ?? "0x0000000000000000000000000000000000000000",
    quoteToken ? account : undefined,
    teller,
    CHAIN,
  );
  const approval = useTokenApproval();
  const flow = useContractWriteFlow({
    address: teller,
    abi: BOND_PURCHASE_ABI as Abi,
    functionName: "purchase",
    toastConfig: {
      pending: { title: "Buying bond...", description: "Waiting for your purchase to confirm." },
      success: {
        title: "Bond bought",
        description: "It's under Your bonds until it can be claimed.",
      },
      error: {
        title: "Bond purchase failed",
        description: "The purchase didn't go through. Please try again.",
        userRejected: { title: "Purchase cancelled", description: "You cancelled the purchase." },
      },
    },
  });
  const [localError, setLocalError] = useState<BondErrorKind>();

  // Record the claim date as soon as the purchase lands, so Your bonds shows it
  // before the indexer catches up. Uses the block time, not the browser clock.
  const { isSuccess, hash } = flow;
  const vestingSec = market?.vestingSec;
  // No unmount guard: the purchase that sells out a market unmounts this card on the next
  // refetch, and the expiry goes to the shared query cache, which outlives the card.
  useEffect(() => {
    if (!isSuccess || !hash || vestingSec === undefined) return;
    (async () => {
      let ts = Date.now() / 1000;
      try {
        const receipt = await publicClient?.getTransactionReceipt({ hash });
        const block =
          receipt && (await publicClient?.getBlock({ blockNumber: receipt.blockNumber }));
        if (block) ts = Number(block.timestamp);
      } catch {
        // fall back to the browser clock
      }
      addPendingBondExpiry(queryClient, account, claimDate(ts, vestingSec));
      queryClient.invalidateQueries({ queryKey: ["reserve-bonds"] });
    })();
  }, [isSuccess, hash, vestingSec, publicClient, queryClient, account]);

  // Guards the isLive + simulate round trips, before the write flow's own guard kicks in.
  const checkingRef = useRef(false);
  const [checking, setChecking] = useState(false);
  const refreshReads = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["readContract"] });
    queryClient.invalidateQueries({ queryKey: ["readContracts"] });
  }, [queryClient]);

  const purchase = useCallback(
    async ({ amountRaw, quotePayoutRaw }: { amountRaw: bigint; quotePayoutRaw: bigint }) => {
      if (!market || !account || !teller || !referrer || !aggregator || !publicClient) return;
      if (checkingRef.current) return;
      checkingRef.current = true;
      setChecking(true);
      setLocalError(undefined);
      const args = [account, referrer, market.id, amountRaw, minAmountOut(quotePayoutRaw)] as const;
      try {
        const live = await publicClient.readContract({
          address: aggregator,
          abi: BondAggregatorABI,
          functionName: "isLive",
          args: [market.id],
        });
        if (!live) {
          setLocalError("market-closed");
          refreshReads();
          return;
        }
        await publicClient.simulateContract({
          address: teller,
          abi: BOND_PURCHASE_ABI,
          functionName: "purchase",
          args,
          account,
        });
        await flow.write({ args, queryKey: reserveBondKeys.markets });
      } catch (e) {
        const kind = bondErrorKind(e);
        setLocalError(kind);
        // The card must show the price and quote the retry will use.
        if (kind === "price-moved" || kind === "market-closed") refreshReads();
      } finally {
        checkingRef.current = false;
        setChecking(false);
      }
    },
    [market, account, teller, referrer, aggregator, publicClient, flow, refreshReads],
  );

  const writeError = flow.error ? bondErrorKind(flow.error) : undefined;
  const error = localError ?? writeError;

  return {
    needsApproval: (amountRaw) => allowance === undefined || allowance < amountRaw,
    approve: (amountRaw) => {
      if (!quoteToken || !teller) return;
      approval.approve({
        tokenAddress: quoteToken,
        spender: teller,
        amount: amountRaw,
        queryKey: allowanceKey,
        chainId: CHAIN,
      });
    },
    purchase,
    status: approval.isPending
      ? "approving"
      : flow.isPending || checking
        ? "confirming"
        : flow.isSuccess
          ? "success"
          : error
            ? "error"
            : "idle",
    error,
    hash: flow.hash,
    reset: () => {
      setLocalError(undefined);
      flow.reset();
    },
  };
}

export function useClaimBonds(): { claim(bonds: MyBond[]): Promise<void>; isPending: boolean } {
  const CHAIN = useBondChainId();
  const teller = getContractAddress(ContractName.BOND_FIXED_TERM_TELLER, CHAIN);
  const toastConfig = {
    pending: { title: "Claiming OHM...", description: "Waiting for your claim to confirm." },
    success: { title: "OHM claimed", description: "Your bonds were redeemed for OHM." },
    error: {
      title: "Claim failed",
      description: "The claim didn't go through. Please try again.",
      userRejected: { title: "Claim cancelled", description: "You cancelled the claim." },
    },
  };
  const single = useContractWriteFlow({
    address: teller,
    abi: BondFixedTermTellerABI as Abi,
    functionName: "redeem",
    toastConfig,
  });
  const batch = useContractWriteFlow({
    address: teller,
    abi: BondFixedTermTellerABI as Abi,
    functionName: "batchRedeem",
    toastConfig,
  });
  return {
    claim: async (bonds) => {
      if (bonds.length === 0) return;
      if (bonds.length === 1) {
        await single.write({ args: [bonds[0].tokenId, bonds[0].amountRaw] });
        return;
      }
      await batch.write({ args: [bonds.map((b) => b.tokenId), bonds.map((b) => b.amountRaw)] });
    },
    isPending: single.isPending || batch.isPending,
  };
}

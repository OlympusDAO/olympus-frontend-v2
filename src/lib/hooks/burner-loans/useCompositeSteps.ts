import { useMemo } from "react";
import { useAccount, useConfig } from "wagmi";
import { readContract, signTypedData } from "@wagmi/core";
import BurnerLoansAuthAbi from "@/abis/BurnerLoansAuth";
import { useTokenAllowance } from "@/lib/hooks/useTokenAllowance";
import type { CompositeAction } from "./composites-flows";
import { useBurnerLoansContracts } from "./useBurnerLoansContracts";
import type { SequenceStep } from "./useTxSequence";
import { useWalletRoute } from "./useWalletRoute";
import { toWalletSteps } from "./wallet-steps";

/**
 * Wallet steps for a Composites action, built when `open` turns on and frozen while it stays
 * on (so allowance refreshes after an approval don't reshuffle them). Every flow here funds
 * only the market asset, so that's the one allowance read.
 */
export function useCompositeSteps({
  action,
  asset,
  open,
  now,
  title,
  symbol,
}: {
  action?: CompositeAction;
  asset: `0x${string}`;
  /** The asset's symbol, for the approval step. */
  symbol?: string;
  open: boolean;
  now: number;
  title?: string;
}) {
  const config = useConfig();
  const { address: account } = useAccount();
  const { chainId, composites, auth } = useBurnerLoansContracts();
  const { route, isSafe } = useWalletRoute(chainId);
  const { allowance } = useTokenAllowance(asset, account, composites);

  // biome-ignore lint/correctness/useExhaustiveDependencies: rebuilt only on open/close
  const steps: SequenceStep[] = useMemo(() => {
    if (!open || !action || !account || !composites || !auth || !route) return [];
    return toWalletSteps(action, {
      route,
      safe: isSafe,
      chainId,
      account,
      composites,
      auth,
      allowances: allowance !== undefined ? { [asset]: allowance } : {},
      now,
      title,
      symbolOf: (token) => (token.toLowerCase() === asset.toLowerCase() ? symbol : undefined),
      readGrantBase: async () => {
        const [accountEpoch, pairEpoch, context] = await Promise.all([
          readContract(config, {
            address: auth,
            abi: BurnerLoansAuthAbi,
            functionName: "accountEpochs",
            args: [account],
          }),
          readContract(config, {
            address: auth,
            abi: BurnerLoansAuthAbi,
            functionName: "pairEpochs",
            args: [account, composites],
          }),
          readContract(config, {
            address: auth,
            abi: BurnerLoansAuthAbi,
            functionName: "authorizationContext",
            args: [account, composites],
          }),
        ]);
        return { accountEpoch, pairEpoch, context };
      },
      signTypedData: (typed) =>
        signTypedData(config, {
          account,
          domain: typed.domain,
          types: typed.types,
          primaryType: typed.primaryType,
          message: typed.message,
        }),
    });
  }, [open]);

  return { steps, route, isSafe, ready: !!route };
}

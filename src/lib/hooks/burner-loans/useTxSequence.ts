import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef, useState } from "react";
import type { Abi, Address, Hash } from "viem";
import { useAccount, useConfig } from "wagmi";
import { getPublicClient, waitForTransactionReceipt, writeContract } from "@wagmi/core";
import { toast as sonnerToast } from "sonner";
import { toast } from "@/components/ui/sonner";
import type { TransactionStep } from "@/components/transaction-steps";
import { describeTxError } from "./burner-errors";

export type SequenceCall = {
  address: Address;
  abi: Abi;
  functionName: string;
  args: readonly unknown[];
};

export type SequenceStep = {
  key: string;
  title: string;
  badges?: { label: string }[];
  /** Built at click time so it uses the freshest quote. */
  call: () => SequenceCall | Promise<SequenceCall>;
  /** Already satisfied (e.g. allowance covers it); shown as complete and skipped. */
  done?: boolean;
};

type StepState = { hash?: Hash; done: boolean };

/**
 * Runs a list of wallet transactions one click at a time: estimate gas (×1.5, matching
 * useContractWriteFlow), send, wait for the receipt, refresh on-chain reads, advance.
 * A failed step stays current so the user can retry it.
 */
export function useTxSequence(steps: SequenceStep[]) {
  const config = useConfig();
  const queryClient = useQueryClient();
  const { address: account } = useAccount();
  const [state, setState] = useState<Record<string, StepState>>({});
  const [busyKey, setBusyKey] = useState<string>();
  const runningRef = useRef(false);

  const isDone = useCallback(
    (step: SequenceStep) => step.done || state[step.key]?.done === true,
    [state],
  );
  const current = steps.find((s) => !isDone(s));
  const isComplete = steps.length > 0 && !current;

  const uiSteps: TransactionStep[] = useMemo(
    () =>
      steps.map((step, i) => ({
        number: i + 1,
        title: step.title,
        badges: step.badges,
        isActive: step.key === current?.key,
        isCompleted: isDone(step),
        isLoading: busyKey === step.key,
        hash: state[step.key]?.hash,
      })),
    [steps, current, isDone, busyKey, state],
  );

  const runNext = useCallback(async () => {
    if (!current || !account || runningRef.current) return;
    runningRef.current = true;
    setBusyKey(current.key);
    let pendingToast: string | number | undefined;
    try {
      const call = await current.call();
      let gas: bigint | undefined;
      try {
        const client = getPublicClient(config);
        if (client) gas = ((await client.estimateContractGas({ ...call, account })) * 3n) / 2n;
      } catch (estimateError) {
        // A revert during estimation is the real failure; surface it instead of letting the
        // wallet show a generic warning.
        if (describeTxError(estimateError).title === "Transaction would fail") throw estimateError;
      }
      const hash = await writeContract(config, { ...call, gas });
      setState((s) => ({ ...s, [current.key]: { hash, done: false } }));
      pendingToast = toast(
        { type: "info", title: `${current.title}…`, description: "Waiting for confirmation." },
        { duration: Infinity },
      );
      const receipt = await waitForTransactionReceipt(config, { hash });
      if (receipt.status !== "success") throw new Error(`${current.title} reverted on-chain.`);
      setState((s) => ({ ...s, [current.key]: { hash, done: true } }));
      sonnerToast.dismiss(pendingToast);
      toast({ type: "success", title: `${current.title} confirmed`, description: "" });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["readContract"] }),
        queryClient.invalidateQueries({ queryKey: ["readContracts"] }),
        queryClient.invalidateQueries({ queryKey: ["burner-loans"] }),
      ]);
    } catch (error) {
      if (pendingToast !== undefined) sonnerToast.dismiss(pendingToast);
      const { title, description } = describeTxError(error);
      toast({ type: "error", title, description });
    } finally {
      runningRef.current = false;
      setBusyKey(undefined);
    }
  }, [current, account, config, queryClient]);

  const reset = useCallback(() => {
    setState({});
    setBusyKey(undefined);
  }, []);

  return {
    steps: uiSteps,
    current,
    currentNumber: current ? steps.indexOf(current) + 1 : steps.length,
    isComplete,
    isBusy: busyKey !== undefined,
    runNext,
    reset,
  };
}

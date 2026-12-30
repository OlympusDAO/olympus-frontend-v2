import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef, useState } from "react";
import type { Abi, Address, Hash } from "viem";
import { useAccount, useConfig } from "wagmi";
import {
  getPublicClient,
  sendCalls,
  waitForCallsStatus,
  waitForTransactionReceipt,
  writeContract,
} from "@wagmi/core";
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

type StepBase = {
  key: string;
  title: string;
  badges?: { label: string }[];
  /** Already satisfied (e.g. allowance covers it); shown as complete and skipped. */
  done?: boolean;
};

export type SequenceStep = StepBase &
  (
    | {
        kind?: "tx";
        /** Built at click time so it uses the freshest quote. */
        call: () => SequenceCall | Promise<SequenceCall>;
      }
    /** An off-chain signature (EIP-712 grant). Nothing is sent. */
    | { kind: "sign"; sign: () => Promise<void> }
    /** Several calls sent as one EIP-5792 batch. */
    | { kind: "batch"; calls: () => Promise<SequenceCall[]> }
  );

type StepState = { hash?: Hash; done: boolean; proposed?: boolean };

/**
 * Runs a list of wallet steps one click at a time: estimate gas (×1.5, matching
 * useContractWriteFlow), send, wait for the receipt, refresh on-chain reads, advance.
 * A failed step stays current so the user can retry it.
 *
 * With `safe`, nothing waits: a Safe returns a Safe transaction hash and executes once its
 * signers have, so each step is marked proposed as soon as the wallet accepts it, and gas
 * isn't estimated (later proposals depend on earlier ones that haven't executed yet).
 */
export function useTxSequence(
  steps: SequenceStep[],
  { safe = false, ready = true }: { safe?: boolean; ready?: boolean } = {},
) {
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
        // A Safe transaction hash isn't an on-chain hash, so it gets no explorer link.
        hash: state[step.key]?.proposed ? undefined : state[step.key]?.hash,
      })),
    [steps, current, isDone, busyKey, state],
  );

  const runNext = useCallback(async () => {
    if (!current || !account || !ready || runningRef.current) return;
    runningRef.current = true;
    setBusyKey(current.key);
    let pendingToast: string | number | undefined;
    try {
      if (current.kind === "sign") {
        await current.sign();
        setState((s) => ({ ...s, [current.key]: { done: true } }));
        return;
      }
      let hash: Hash | undefined;
      if (current.kind === "batch") {
        const calls = await current.calls();
        const { id } = await sendCalls(config, {
          account,
          calls: calls.map((c) => ({
            to: c.address,
            abi: c.abi,
            functionName: c.functionName,
            args: c.args,
          })),
        });
        if (safe) {
          setState((s) => ({
            ...s,
            [current.key]: { done: true, proposed: true, hash: id as Hash },
          }));
          toast({
            type: "success",
            title: "Proposed to your Safe",
            description: "Waiting for signers.",
          });
          return;
        }
        pendingToast = toast(
          { type: "info", title: `${current.title}…`, description: "Waiting for confirmation." },
          { duration: Infinity },
        );
        const status = await waitForCallsStatus(config, { id });
        hash = status.receipts?.[status.receipts.length - 1]?.transactionHash;
        if (status.status !== "success") throw new Error(`${current.title} reverted on-chain.`);
      } else {
        const call = await current.call();
        let gas: bigint | undefined;
        if (!safe) {
          try {
            const client = getPublicClient(config);
            if (client) gas = ((await client.estimateContractGas({ ...call, account })) * 3n) / 2n;
          } catch (estimateError) {
            // A revert during estimation is the real failure; surface it instead of letting
            // the wallet show a generic warning.
            if (describeTxError(estimateError).title === "Transaction would fail")
              throw estimateError;
          }
        }
        hash = await writeContract(config, { ...call, gas });
        if (safe) {
          setState((s) => ({ ...s, [current.key]: { hash, done: true, proposed: true } }));
          toast({
            type: "success",
            title: `${current.title} proposed`,
            description: "Waiting for signers.",
          });
          return;
        }
        setState((s) => ({ ...s, [current.key]: { hash, done: false } }));
        pendingToast = toast(
          { type: "info", title: `${current.title}…`, description: "Waiting for confirmation." },
          { duration: Infinity },
        );
        const receipt = await waitForTransactionReceipt(config, { hash });
        if (receipt.status !== "success") throw new Error(`${current.title} reverted on-chain.`);
      }
      setState((s) => ({ ...s, [current.key]: { hash, done: true } }));
      if (pendingToast !== undefined) sonnerToast.dismiss(pendingToast);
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
  }, [current, account, ready, config, queryClient, safe]);

  const reset = useCallback(() => {
    setState({});
    setBusyKey(undefined);
  }, []);

  return {
    steps: uiSteps,
    current,
    currentNumber: current ? steps.indexOf(current) + 1 : steps.length,
    isComplete,
    /** Every step was proposed to a Safe and is waiting for its signers. */
    isProposed: isComplete && steps.some((s) => state[s.key]?.proposed),
    isBusy: busyKey !== undefined,
    /** False until the wallet type is known. */
    isReady: ready,
    runNext,
    reset,
  };
}

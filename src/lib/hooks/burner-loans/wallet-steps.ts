import { erc20Abi, type Abi, type Address, type Hex } from "viem";
import BurnerLoansAuthAbi from "@/abis/BurnerLoansAuth";
import BurnerLoansCompositesAbi from "@/abis/BurnerLoansComposites";
import { SIGNATURE_DATA, encodePermissions, grantTypedData, type Grant } from "./composites-encode";
import type { CompositeAction } from "./composites-flows";
import type { SequenceCall, SequenceStep } from "./useTxSequence";

/**
 * How a wallet authorizes Composites:
 * - `sign`: a plain EOA signs a one-time EIP-712 grant and sends `executeWithGrant`.
 * - `batch`: an account with code that can batch (a Safe, or a 7702 smart account) approves a
 *   one-time grant on-chain inside the same atomic batch as `execute`. Signed grants from
 *   accounts with code go through ERC-1271, which not every delegate implements.
 * - `sequential`: a Safe that can't batch approves a reusable 72-hour grant, then executes.
 */
export type WalletRoute = "sign" | "batch" | "sequential";

export function walletRoute({
  isSafe,
  hasCode,
  canBatch,
}: {
  isSafe: boolean;
  hasCode: boolean;
  canBatch: boolean;
}): WalletRoute {
  if ((isSafe || hasCode) && canBatch) return "batch";
  if (isSafe) return "sequential";
  return "sign";
}

export const ONE_TIME_GRANT_SECONDS = 30 * 60;
export const REUSABLE_GRANT_SECONDS = 72 * 60 * 60;

/**
 * How long past now a new loan's maturity may land: a Safe executes once its signers have,
 * which can take days.
 */
export function signingWindowSeconds(isSafe: boolean): number {
  return isSafe ? REUSABLE_GRANT_SECONDS : 3600;
}

// Each build's signature lives in that build's closure, so its step gets its own key; a
// rebuilt list (the dialog reopened) must not inherit "signed" from the last one.
let buildSeq = 0;

export type GrantBase = { accountEpoch: bigint; pairEpoch: bigint; context: Hex };

export type WalletStepOptions = {
  route: WalletRoute;
  chainId: number;
  account: Address;
  composites: Address;
  auth: Address;
  /** Current allowances to Composites, by token. Missing means unknown (approve). */
  allowances: Partial<Record<Address, bigint>>;
  /** Chain time in seconds. */
  now: number;
  readGrantBase: () => Promise<GrantBase>;
  signTypedData: (typed: ReturnType<typeof grantTypedData>) => Promise<Hex>;
  /** Shown on the execute step. */
  title?: string;
  /** A Safe executes once its signers have, so its deadlines are 72 hours. */
  safe?: boolean;
  /** Token symbol for approval step titles. */
  symbolOf?: (token: Address) => string | undefined;
};

const approveCall = (token: Address, spender: Address, amount: bigint): SequenceCall => ({
  address: token,
  abi: erc20Abi as Abi,
  functionName: "approve",
  args: [spender, amount],
});

function executeArgs(action: CompositeAction, deadline: number) {
  return [action.funding, action.operations, action.outputs, action.flash, deadline] as const;
}

/** Wallet steps for one Composites action, for the given route. */
export function toWalletSteps(action: CompositeAction, o: WalletStepOptions): SequenceStep[] {
  const needsGrant = action.actions !== 0;
  const title = o.title ?? "Confirm in one transaction";
  const oneTimeDeadline = o.now + (o.safe ? REUSABLE_GRANT_SECONDS : ONE_TIME_GRANT_SECONDS);
  const build = ++buildSeq;

  const grant = async (multiple: boolean, deadline: number): Promise<Grant> => {
    const base = await o.readGrantBase();
    return {
      account: o.account,
      operator: o.composites,
      ...base,
      deadline,
      multiple,
      actions: action.actions,
      permissions: encodePermissions(action.permissions!),
    };
  };
  const execute = (deadline: number): SequenceCall => ({
    address: o.composites,
    abi: BurnerLoansCompositesAbi as Abi,
    functionName: "execute",
    args: executeArgs(action, deadline),
  });
  const approveGrant = (g: Grant): SequenceCall => ({
    address: o.auth,
    abi: BurnerLoansAuthAbi as Abi,
    functionName: "approveGrant",
    args: [g],
  });
  // Exact approvals: Composites refunds what it doesn't use, so nothing is left approved.
  const approvals = action.funding.map(({ token, amount }) => ({
    token,
    amount,
    covered: (o.allowances[token] ?? 0n) >= amount,
  }));

  if (o.route === "batch") {
    return [
      {
        key: "batch",
        kind: "batch",
        title,
        calls: async () => [
          ...approvals
            .filter((a) => !a.covered)
            .map((a) => approveCall(a.token, o.composites, a.amount)),
          ...(needsGrant ? [approveGrant(await grant(false, oneTimeDeadline))] : []),
          execute(oneTimeDeadline),
        ],
      },
    ];
  }

  const steps: SequenceStep[] = approvals.map((a) => ({
    key: `approve-${a.token}`,
    title: `Approve ${o.symbolOf?.(a.token) ?? "token"}`,
    done: a.covered,
    call: () => approveCall(a.token, o.composites, a.amount),
  }));

  if (!needsGrant) {
    steps.push({ key: "execute", title, call: () => execute(oneTimeDeadline) });
    return steps;
  }

  if (o.route === "sequential") {
    const deadline = o.now + REUSABLE_GRANT_SECONDS;
    steps.push({
      key: "grant",
      title: "Give Composites permission (72 hours)",
      call: async () => approveGrant(await grant(true, deadline)),
    });
    steps.push({ key: "execute", title, call: () => execute(deadline) });
    return steps;
  }

  // sign: the signature is held here between the two steps.
  let signed: { grant: Grant; signature: Hex } | undefined;
  steps.push({
    key: `sign-${build}`,
    kind: "sign",
    title: "Sign permission (free)",
    sign: async () => {
      const g = await grant(false, oneTimeDeadline);
      signed = { grant: g, signature: await o.signTypedData(grantTypedData(g, o.chainId, o.auth)) };
    },
  });
  steps.push({
    key: "execute",
    title,
    call: () => {
      if (!signed) throw new Error("Sign the permission first.");
      return {
        address: o.composites,
        abi: BurnerLoansCompositesAbi as Abi,
        functionName: "executeWithGrant",
        args: [
          ...executeArgs(action, signed.grant.deadline),
          { grant: signed.grant, signatureData: SIGNATURE_DATA, signature: signed.signature },
        ],
      };
    },
  });
  return steps;
}

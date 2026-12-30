import { describe, expect, it } from "vitest";
import type { Address } from "viem";
import { depositBorrow, repayWithUsde, type FlowContext } from "../composites-flows";
import {
  REUSABLE_GRANT_SECONDS,
  signingWindowSeconds,
  toWalletSteps,
  walletRoute,
  type WalletStepOptions,
} from "../wallet-steps";
import type { SequenceCall } from "../useTxSequence";

const ctx: FlowContext = {
  account: "0x7099700000000000000000000000000000000b0b",
  composites: "0x38d8fc4f435c31bEFAa432A24D4FF7FED635ce9E",
  asset: "0x843B30AF18D2589f9FEDC5F204823Eb25a58a9F1",
  ohm: "0x784cA0C006b8651BAB183829A99fA46BeCe50dBc",
  dai: "0x0bfE78f082d6f54fb6e5c8d3797ED9b6313395Ac",
  poolFee: 3000,
  maxMaturity: 1_800_000_000,
};
const E18 = 10n ** 18n;
const loan = depositBorrow(ctx, {
  deposit: 1000n * E18,
  borrow: 10n * 10n ** 9n,
  feeBudget: 0n,
  existing: { collateral: 0n, debtOhm: 0n },
});

function options(over: Partial<WalletStepOptions>): WalletStepOptions {
  return {
    route: "sign",
    chainId: 11155111,
    account: ctx.account,
    composites: ctx.composites,
    auth: "0xb41D0a236A8653AB1Ba2aF4ea58e857dAC6AF991" as Address,
    allowances: {},
    now: 1_700_000_000,
    readGrantBase: async () => ({
      accountEpoch: 0n,
      pairEpoch: 0n,
      context: `0x${"11".repeat(32)}`,
    }),
    signTypedData: async () => `0x${"22".repeat(65)}`,
    ...over,
  };
}

describe("walletRoute", () => {
  it("signs for a plain EOA, batches for accounts with code that can batch", () => {
    expect(walletRoute({ isSafe: false, hasCode: false, canBatch: false })).toBe("sign");
    expect(walletRoute({ isSafe: false, hasCode: false, canBatch: true })).toBe("sign");
    expect(walletRoute({ isSafe: true, hasCode: true, canBatch: true })).toBe("batch");
    expect(walletRoute({ isSafe: false, hasCode: true, canBatch: true })).toBe("batch");
    expect(walletRoute({ isSafe: true, hasCode: true, canBatch: false })).toBe("sequential");
  });
});

describe("toWalletSteps", () => {
  it("EOA with allowance covered: sign then executeWithGrant", async () => {
    const steps = toWalletSteps(loan, options({ allowances: { [ctx.asset]: 2000n * E18 } }));
    expect(steps.filter((s) => !s.done).map((s) => s.kind ?? "tx")).toEqual(["sign", "tx"]);
    const sign = steps.find((s) => s.kind === "sign")!;
    if (sign.kind === "sign") await sign.sign();
    const exec = steps[steps.length - 1];
    const call = (await (exec as { call: () => Promise<SequenceCall> }).call()) as SequenceCall;
    expect(call.functionName).toBe("executeWithGrant");
  });

  it("no grant needed: plain execute, no signature", () => {
    const repay = repayWithUsde(ctx, { repay: 1n, usdeMaxIn: 40n * E18 });
    const steps = toWalletSteps(repay, options({}));
    expect(steps.map((s) => s.kind ?? "tx")).toEqual(["tx", "tx"]);
    expect(steps.map((s) => s.key)).toEqual([`approve-${ctx.asset}`, "execute"]);
  });

  it("Safe that can batch: one batch of approve, approveGrant, execute", async () => {
    const steps = toWalletSteps(loan, options({ route: "batch" }));
    expect(steps).toHaveLength(1);
    const step = steps[0];
    expect(step.kind).toBe("batch");
    const calls = step.kind === "batch" ? await step.calls() : [];
    expect(calls.map((c) => c.functionName)).toEqual(["approve", "approveGrant", "execute"]);
    const grant = calls[1].args[0] as { multiple: boolean };
    expect(grant.multiple).toBe(false);
  });

  it("Safe that can't batch: approve, a 72-hour reusable grant, then execute", async () => {
    const steps = toWalletSteps(loan, options({ route: "sequential" }));
    expect(steps.map((s) => s.key)).toEqual([`approve-${ctx.asset}`, "grant", "execute"]);
    const grantCall = await (steps[1] as { call: () => Promise<SequenceCall> }).call();
    const grant = grantCall.args[0] as { multiple: boolean; deadline: number };
    expect(grant.multiple).toBe(true);
    expect(grant.deadline).toBe(1_700_000_000 + 259_200);
    const exec = await (steps[2] as { call: () => Promise<SequenceCall> }).call();
    expect(exec.functionName).toBe("execute");
  });
});

const deadlineOf = (call: SequenceCall) => (call.args as unknown[])[4];

describe("Safe signing time", () => {
  it("gives a Safe batch 72 hours to collect signatures", async () => {
    const steps = toWalletSteps(loan, options({ route: "batch", safe: true }));
    const step = steps[0];
    const calls = step.kind === "batch" ? await step.calls() : [];
    expect(deadlineOf(calls[calls.length - 1])).toBe(1_700_000_000 + REUSABLE_GRANT_SECONDS);
  });

  it("gives a Safe 72 hours on actions that need no permission", async () => {
    const repay = repayWithUsde(ctx, { repay: 5n * 10n ** 9n, usdeMaxIn: 200n * E18 });
    const steps = toWalletSteps(repay, options({ route: "sequential", safe: true }));
    const exec = steps[steps.length - 1] as { call: () => SequenceCall };
    expect(deadlineOf(exec.call())).toBe(1_700_000_000 + REUSABLE_GRANT_SECONDS);
  });

  it("sizes the maturity allowance to the wallet", () => {
    expect(signingWindowSeconds(true)).toBe(REUSABLE_GRANT_SECONDS);
    expect(signingWindowSeconds(false)).toBe(3600);
  });
});

describe("rebuilding steps", () => {
  it("gives each build's signature step its own key, so a reopened dialog asks to sign again", () => {
    const a = toWalletSteps(loan, options({}));
    const b = toWalletSteps(loan, options({}));
    const key = (s: typeof a) => s.find((x) => x.kind === "sign")!.key;
    expect(key(a)).not.toBe(key(b));
  });
});

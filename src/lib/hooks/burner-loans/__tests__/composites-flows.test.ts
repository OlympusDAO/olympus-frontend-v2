import { describe, expect, it } from "vitest";
import { decodeAbiParameters, zeroAddress } from "viem";
import { ACTION, OP_KIND, OUTPUT_TARGET } from "../composites-encode";
import {
  borrowSwap,
  closeWithCollateral,
  depositBorrow,
  flashCapacityExceeded,
  leverage,
  repayWithUsde,
  type FlowContext,
} from "../composites-flows";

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
const E9 = 10n ** 9n;
const none = { collateral: 0n, debtOhm: 0n };
const kinds = (a: { operations: { kind: number }[] }) => a.operations.map((o) => o.kind);

function decodeWithdraw(data: `0x${string}`) {
  return decodeAbiParameters(
    [
      {
        type: "tuple",
        components: [
          { name: "asset", type: "address" },
          { name: "amount", type: "uint128" },
          { name: "recipient", type: "address" },
          { name: "tokenOut", type: "address" },
          { name: "minAmountOut", type: "uint256" },
        ],
      },
    ],
    data,
  )[0];
}

describe("depositBorrow", () => {
  it("deposits then borrows to the wallet in one batch", () => {
    const a = depositBorrow(ctx, {
      deposit: 10_000n * E18,
      borrow: 300n * E9,
      feeBudget: 0n,
      existing: none,
    });
    expect(kinds(a)).toEqual([OP_KIND.deposit, OP_KIND.borrow]);
    expect(a.actions).toBe(ACTION.deposit | ACTION.borrow);
    expect(a.funding).toEqual([{ token: ctx.asset, amount: 10_000n * E18 }]);
    expect(a.permissions?.borrowRecipient).toBe(ctx.account);
    expect(a.permissions?.maxDebt).toBe(300n * E9);
    expect(a.flash.amount).toBe(0n);
  });
});

describe("borrowSwap", () => {
  it("borrows to Composites, sells for USDe and bounds the return", () => {
    const a = borrowSwap(ctx, {
      deposit: 10_000n * E18,
      borrow: 300n * E9,
      feeBudget: 0n,
      existing: none,
      usdeMinOut: 6_656n * E18,
    });
    expect(kinds(a)).toEqual([OP_KIND.deposit, OP_KIND.borrow, OP_KIND.swapExactInput]);
    expect(a.permissions?.borrowRecipient).toBe(ctx.composites);
    expect(a.outputs).toEqual([{ token: ctx.asset, minReturned: 6_656n * E18 }]);
  });
});

describe("leverage", () => {
  it("flash → DAI to USDe → deposit → borrow → OHM to DAI for the flash", () => {
    const a = leverage(ctx, {
      deposit: 10_000n * E18,
      borrow: 449n * E9,
      feeBudget: 0n,
      existing: none,
      flashDai: 10_000n * E18,
      daiToUsdeMinOut: 9_900n * E18,
    });
    expect(kinds(a)).toEqual([
      OP_KIND.swapExactInput,
      OP_KIND.deposit,
      OP_KIND.borrow,
      OP_KIND.swapExactOutput,
    ]);
    expect(a.flash).toEqual({ amount: 10_000n * E18, maxFee: 0n });
    const last = decodeAbiParameters(
      [
        {
          type: "tuple",
          components: [
            { name: "tokenIn", type: "address" },
            { name: "tokenOut", type: "address" },
            { name: "outputTarget", type: "uint8" },
            { name: "amountOut", type: "uint256" },
            { name: "maxAmountIn", type: "uint256" },
            { name: "route", type: "bytes" },
          ],
        },
      ],
      a.operations[3].data,
    )[0];
    expect(last.outputTarget).toBe(OUTPUT_TARGET.flashRepayment);
    expect(last.amountOut).toBe(0n);
    expect(last.route.slice(0, 42)).toBe(ctx.dai.toLowerCase());
  });

  it("caps an existing loan's resulting position, not just the new amounts", () => {
    const a = leverage(ctx, {
      deposit: 1_000n * E18,
      borrow: 50n * E9,
      feeBudget: 0n,
      existing: { collateral: 10_000n * E18, debtOhm: 300n * E9 },
      flashDai: 1_000n * E18,
      daiToUsdeMinOut: 990n * E18,
    });
    expect(a.permissions?.maxCollateral).toBe(11_990n * E18);
    expect(a.permissions?.maxDebt).toBe(350n * E9);
  });
});

describe("repayWithUsde", () => {
  it("needs no grant when it only repays", () => {
    const a = repayWithUsde(ctx, { repay: 300n * E9, usdeMaxIn: 6_800n * E18 });
    expect(kinds(a)).toEqual([OP_KIND.swapExactOutput, OP_KIND.repay]);
    expect(a.actions).toBe(0);
    expect(a.permissions).toBeUndefined();
  });

  it("withdraws everything to the wallet when asked", () => {
    const a = repayWithUsde(ctx, {
      repay: 300n * E9,
      usdeMaxIn: 6_800n * E18,
      withdrawCredit: 10_000n * E18 - 1n,
    });
    expect(kinds(a)).toEqual([OP_KIND.swapExactOutput, OP_KIND.repay, OP_KIND.withdraw]);
    expect(a.actions).toBe(ACTION.withdraw);
    expect(a.permissions?.withdrawRecipient).toBe(ctx.account);
  });
});

describe("closeWithCollateral", () => {
  it("withdraws the on-chain credit, not a rounded deposit", () => {
    const credit = 10_000n * E18 - 1n;
    const a = closeWithCollateral(ctx, {
      debtOhm: 300n * E9,
      collateralCredit: credit,
      flashDai: 6_800n * E18,
      buyBackMaxIn: 6_820n * E18,
    });
    expect(kinds(a)).toEqual([
      OP_KIND.swapExactOutput,
      OP_KIND.repay,
      OP_KIND.withdraw,
      OP_KIND.swapExactOutput,
    ]);
    const w = decodeWithdraw(a.operations[2].data);
    expect(w.amount).toBe(credit);
    expect(w.recipient).toBe(ctx.composites);
    expect(a.permissions?.withdrawRecipient).toBe(ctx.composites);
    expect(a.permissions?.minCollateral).toBe(0n);
    expect(a.outputs).toEqual([{ token: ctx.asset, minReturned: credit - 6_820n * E18 }]);
    expect(a.funding).toEqual([]);
    expect(a.permissions?.depositAsset).toBe(zeroAddress);
  });
});

describe("flashCapacityExceeded", () => {
  it("compares against the lender's balance", () => {
    expect(flashCapacityExceeded(101n * E18, 100n * E18)).toBe(true);
    expect(flashCapacityExceeded(100n * E18, 100n * E18)).toBe(false);
  });
});

describe("closeWithCollateral slippage", () => {
  it("caps the buy-back swap at its own max input, not the whole collateral", () => {
    const a = closeWithCollateral(ctx, {
      debtOhm: 300n * E9,
      collateralCredit: 10_000n * E18,
      flashDai: 1_000n * E18,
      buyBackMaxIn: 1_005n * E18,
    });
    const swap = decodeAbiParameters(
      [
        {
          type: "tuple",
          components: [
            { name: "tokenIn", type: "address" },
            { name: "tokenOut", type: "address" },
            { name: "outputTarget", type: "uint8" },
            { name: "amountOut", type: "uint256" },
            { name: "maxAmountIn", type: "uint256" },
            { name: "route", type: "bytes" },
          ],
        },
      ],
      a.operations[3].data,
    )[0];
    expect(swap.maxAmountIn).toBe(1_005n * E18);
    // What comes back is at least the collateral minus the most the buy-back may spend.
    expect(a.outputs).toEqual([{ token: ctx.asset, minReturned: 8_995n * E18 }]);
  });
});

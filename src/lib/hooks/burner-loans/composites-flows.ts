import { zeroAddress, type Address } from "viem";
import {
  ACTION,
  OUTPUT_TARGET,
  encodePath,
  op,
  type Operation,
  type Permissions,
} from "./composites-encode";

/**
 * Builders that turn form inputs (plus quotes the caller already took) into one Composites
 * batch. Positions belong to the caller; every token Composites pulls is listed in `funding`
 * and needs an ERC-20 approval to Composites. Unused balances are refunded by the contract.
 *
 * Routes are fixed: OHM↔USDe and DAI↔USDe direct, OHM↔DAI through USDe. Withdrawals return
 * the market asset itself (markets with `withdrawAsShares` aren't supported here).
 */
export type FlowContext = {
  account: Address;
  composites: Address;
  /** The market's collateral, also the USDe side of every route. */
  asset: Address;
  ohm: Address;
  dai: Address;
  poolFee: number;
  /** Ceiling for the resulting maturity when a grant covers borrowing. */
  maxMaturity: number;
};

export type Funding = { token: Address; amount: bigint };
export type Output = { token: Address; minReturned: bigint };

export type CompositeAction = {
  funding: Funding[];
  operations: Operation[];
  outputs: Output[];
  flash: { amount: bigint; maxFee: bigint };
  /** Grant action bits; 0 means plain `execute` with no grant. */
  actions: number;
  permissions?: Permissions;
};

export type ExistingPosition = { collateral: bigint; debtOhm: bigint };

const NO_FLASH = { amount: 0n, maxFee: 0n };

function permissions(
  ctx: FlowContext,
  p: Partial<Permissions> & Pick<Permissions, "maxCollateral" | "maxDebt" | "minCollateral">,
): Permissions {
  return {
    depositAsset: zeroAddress,
    borrowAsset: zeroAddress,
    borrowRecipient: zeroAddress,
    withdrawAsset: zeroAddress,
    withdrawRecipient: zeroAddress,
    extendAsset: zeroAddress,
    maxMaturity: ctx.maxMaturity,
    ...p,
  };
}

function funded(token: Address, amount: bigint): Funding[] {
  return amount > 0n ? [{ token, amount }] : [];
}

type BorrowInputs = {
  deposit: bigint;
  borrow: bigint;
  /** Fee cap in collateral units; funded on top of the deposit and refunded if unused. */
  feeBudget: bigint;
  existing: ExistingPosition;
};

function borrowBatch(
  ctx: FlowContext,
  { deposit, borrow, feeBudget, existing }: BorrowInputs,
  recipient: Address,
  extraCollateral = 0n,
) {
  const operations: Operation[] = [];
  if (deposit + extraCollateral > 0n)
    operations.push(op.deposit(ctx.asset, deposit + extraCollateral));
  if (borrow > 0n) operations.push(op.borrow(ctx.asset, borrow, recipient, feeBudget));
  const actions =
    (deposit + extraCollateral > 0n ? ACTION.deposit : 0) | (borrow > 0n ? ACTION.borrow : 0);
  return {
    operations,
    actions,
    permissions: permissions(ctx, {
      depositAsset: deposit + extraCollateral > 0n ? ctx.asset : zeroAddress,
      maxCollateral: existing.collateral + deposit + extraCollateral,
      borrowAsset: borrow > 0n ? ctx.asset : zeroAddress,
      borrowRecipient: borrow > 0n ? recipient : zeroAddress,
      maxDebt: existing.debtOhm + borrow,
      minCollateral: 0n,
    }),
  };
}

/** Deposit and borrow in one transaction; OHM goes to the wallet. */
export function depositBorrow(ctx: FlowContext, inputs: BorrowInputs): CompositeAction {
  return {
    funding: funded(ctx.asset, inputs.deposit + inputs.feeBudget),
    ...borrowBatch(ctx, inputs, ctx.account),
    outputs: [],
    flash: NO_FLASH,
  };
}

/** Borrow, then sell the OHM for USDe to the wallet. */
export function borrowSwap(
  ctx: FlowContext,
  inputs: BorrowInputs & { usdeMinOut: bigint },
): CompositeAction {
  const batch = borrowBatch(ctx, inputs, ctx.composites);
  batch.operations.push(
    op.swapExactInput(
      ctx.ohm,
      ctx.asset,
      inputs.borrow,
      inputs.usdeMinOut,
      encodePath([ctx.ohm, ctx.asset], ctx.poolFee),
    ),
  );
  return {
    funding: funded(ctx.asset, inputs.deposit + inputs.feeBudget),
    ...batch,
    outputs: [{ token: ctx.asset, minReturned: inputs.usdeMinOut }],
    flash: NO_FLASH,
  };
}

/**
 * Leverage: flash-borrow DAI, buy USDe, deposit it with the user's, borrow OHM to Composites,
 * then sell just enough OHM (via USDe) to repay the flash. Leftover OHM is refunded.
 */
export function leverage(
  ctx: FlowContext,
  inputs: BorrowInputs & { flashDai: bigint; daiToUsdeMinOut: bigint; flashMaxFee?: bigint },
): CompositeAction {
  const batch = borrowBatch(ctx, inputs, ctx.composites, inputs.daiToUsdeMinOut);
  batch.operations.unshift(
    op.swapExactInput(
      ctx.dai,
      ctx.asset,
      inputs.flashDai,
      inputs.daiToUsdeMinOut,
      encodePath([ctx.dai, ctx.asset], ctx.poolFee),
    ),
  );
  batch.operations.push(
    op.swapExactOutput(
      ctx.ohm,
      ctx.dai,
      OUTPUT_TARGET.flashRepayment,
      0n,
      inputs.borrow,
      encodePath([ctx.dai, ctx.asset, ctx.ohm], ctx.poolFee),
    ),
  );
  return {
    funding: funded(ctx.asset, inputs.deposit + inputs.feeBudget),
    ...batch,
    outputs: [],
    flash: { amount: inputs.flashDai, maxFee: inputs.flashMaxFee ?? 0n },
  };
}

/**
 * Buy exactly `repay` OHM with up to `usdeMaxIn` USDe and repay. With `withdrawCredit`, also
 * withdraw that much collateral (the on-chain credit) to the wallet, which needs a grant.
 */
export function repayWithUsde(
  ctx: FlowContext,
  {
    repay,
    usdeMaxIn,
    withdrawCredit,
  }: { repay: bigint; usdeMaxIn: bigint; withdrawCredit?: bigint },
): CompositeAction {
  const operations = [
    op.swapExactOutput(
      ctx.asset,
      ctx.ohm,
      OUTPUT_TARGET.amount,
      repay,
      usdeMaxIn,
      encodePath([ctx.ohm, ctx.asset], ctx.poolFee),
    ),
    op.repay(ctx.asset, repay),
  ];
  const withdraw = withdrawCredit !== undefined && withdrawCredit > 0n;
  if (withdraw) {
    operations.push(op.withdraw(ctx.asset, withdrawCredit, ctx.account, ctx.asset, 1n));
  }
  return {
    funding: funded(ctx.asset, usdeMaxIn),
    operations,
    outputs: [],
    flash: NO_FLASH,
    actions: withdraw ? ACTION.withdraw : 0,
    permissions: withdraw
      ? permissions(ctx, {
          withdrawAsset: ctx.asset,
          withdrawRecipient: ctx.account,
          maxCollateral: 0n,
          maxDebt: 0n,
          minCollateral: 0n,
        })
      : undefined,
  };
}

/**
 * Close a loan with its own collateral: flash DAI, buy the OHM owed, repay, withdraw all
 * collateral to Composites, buy back the DAI the flash needs, refund the rest as USDe.
 */
export function closeWithCollateral(
  ctx: FlowContext,
  {
    debtOhm,
    collateralCredit,
    flashDai,
    buyBackMaxIn,
    flashMaxFee,
  }: {
    debtOhm: bigint;
    collateralCredit: bigint;
    flashDai: bigint;
    /** Most collateral the DAI buy-back may spend: its quote plus slippage. */
    buyBackMaxIn: bigint;
    flashMaxFee?: bigint;
  },
): CompositeAction {
  return {
    funding: [],
    operations: [
      op.swapExactOutput(
        ctx.dai,
        ctx.ohm,
        OUTPUT_TARGET.amount,
        debtOhm,
        flashDai,
        encodePath([ctx.ohm, ctx.asset, ctx.dai], ctx.poolFee),
      ),
      op.repay(ctx.asset, debtOhm),
      op.withdraw(ctx.asset, collateralCredit, ctx.composites, ctx.asset, 1n),
      op.swapExactOutput(
        ctx.asset,
        ctx.dai,
        OUTPUT_TARGET.flashRepayment,
        0n,
        buyBackMaxIn,
        encodePath([ctx.dai, ctx.asset], ctx.poolFee),
      ),
    ],
    // The swap spends at most buyBackMaxIn, so at least the rest comes back.
    outputs: [
      {
        token: ctx.asset,
        minReturned: collateralCredit > buyBackMaxIn ? collateralCredit - buyBackMaxIn : 0n,
      },
    ],
    flash: { amount: flashDai, maxFee: flashMaxFee ?? 0n },
    actions: ACTION.withdraw,
    permissions: permissions(ctx, {
      withdrawAsset: ctx.asset,
      withdrawRecipient: ctx.composites,
      maxCollateral: 0n,
      maxDebt: 0n,
      minCollateral: 0n,
    }),
  };
}

/** The flash lender's real capacity is its DAI balance, not `maxFlashLoan`. */
export function flashCapacityExceeded(flashDai: bigint, lenderBalance: bigint): boolean {
  return flashDai > lenderBalance;
}

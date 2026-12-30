import { BaseError, ContractFunctionRevertedError, formatUnits } from "viem";

const PRICE_MOVED = "The price moved past your slippage limit. Review the new quote and try again.";
const EXPIRED = "This took too long to confirm and expired. Review and try again.";
const STALE_PERMISSION =
  "Your permission is out of date, usually because another action used it first. Review and sign again.";

/** Plain-language messages for the reverts a borrower can actually hit. */
const MESSAGES: Record<string, (args: readonly unknown[]) => string> = {
  BurnerLoans_SameBlockRepay: () =>
    "You can't repay in the same block you borrowed. Wait a few seconds and try again.",
  BurnerLoans_FeeExceedsMax: () =>
    "The fee went up since your quote. Review the new fee and try again.",
  BurnerLoans_MaturityHorizonExceeded: () =>
    "That due date is past the furthest one allowed. Pick a shorter extension.",
  FLOAN_MaturityHorizonExceeded: () =>
    "That due date is past the furthest one allowed. Pick a shorter extension.",
  BurnerLoans_ExtensionMaturityNotFuture: () =>
    "That extension would still end in the past. Repay this loan instead.",
  BurnerLoans_PositionExpired: () =>
    "This loan is past its due date and can be liquidated. It can only be repaid now.",
  BurnerLoans_AssetDebtCapExceeded: (args) =>
    `This market has ${formatUnits(BigInt(String(args[2] ?? 0)), 9)} OHM left to lend. Borrow less.`,
  BurnerLoans_RepayExceedsDebt: () => "That's more than you owe.",
  BurnerLoans_InsufficientCollateral: () => "That's more collateral than you have deposited.",
  BurnerLoans_NoCollateral: () => "Add collateral before borrowing.",
  BurnerLoans_UnhealthyFinalPosition: () =>
    "That would leave the loan below the collateral it needs. Borrow less or add more collateral.",
  AssetManager_MinimumDepositNotMet: (args) =>
    `The minimum deposit is ${formatUnits(BigInt(String(args[2] ?? 0)), 18)}. Deposit more.`,
  NotEnabled: () => "Burner Loans is paused right now.",
  // Composites batches
  BurnerLoansComposites_InsufficientReturn: () => PRICE_MOVED,
  BurnerLoansComposites_InsufficientOutput: () => PRICE_MOVED,
  BurnerLoansComposites_ExchangeInputLimitExceeded: () => PRICE_MOVED,
  InsufficientOutput: () => PRICE_MOVED,
  InputLimitExceeded: () => PRICE_MOVED,
  BurnerLoansComposites_BatchExpired: () => EXPIRED,
  DeadlineExpired: () => EXPIRED,
  OperatorAuth_ExpiredGrant: () => EXPIRED,
  OperatorAuth_InvalidEpoch: () => STALE_PERMISSION,
  OperatorAuth_InvalidContext: () => STALE_PERMISSION,
  OperatorAuth_InvalidSignature: () =>
    "Your wallet's signature wasn't accepted. If this is a smart account, try again from a wallet that can batch transactions.",
  BurnerLoansCore_ResultOutsideGrant: () =>
    "The result went past what you gave permission for, usually because a price moved. Review and try again.",
  BurnerLoansCore_UnlistedOperator: () =>
    "One-transaction actions are turned off right now. Use the step-by-step flow.",
  BurnerLoansComposites_InvalidFlashAmount: () =>
    "The flash loan is larger than the lender can provide right now.",
  BurnerLoansComposites_FlashFeeTooHigh: () => "The flash loan fee went up. Review and try again.",
  BurnerLoansComposites_InsufficientFunds: () => PRICE_MOVED,
};

/** Best human-readable explanation of a failed write or estimate. */
export function describeTxError(error: unknown): { title: string; description: string } {
  if (error instanceof BaseError) {
    if (/user rejected|user denied/i.test(error.shortMessage ?? error.message)) {
      return { title: "Transaction cancelled", description: "You cancelled it in your wallet." };
    }
    const revert = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError) {
      const name = revert.data?.errorName;
      if (name && MESSAGES[name]) {
        return {
          title: "Transaction would fail",
          description: MESSAGES[name](revert.data?.args ?? []),
        };
      }
      if (name) return { title: "Transaction would fail", description: name };
    }
    if (/insufficient funds/i.test(error.shortMessage ?? "")) {
      return { title: "Not enough ETH", description: "You don't have enough ETH to pay for gas." };
    }
    return { title: "Transaction failed", description: error.shortMessage || error.message };
  }
  return {
    title: "Transaction failed",
    description: error instanceof Error ? error.message : "Something went wrong.",
  };
}

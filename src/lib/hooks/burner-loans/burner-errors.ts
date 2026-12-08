import { BaseError, ContractFunctionRevertedError, formatUnits } from "viem";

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

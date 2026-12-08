import { erc20Abi, zeroAddress, type Abi, type Address } from "viem";
import { readContract } from "@wagmi/core";
import type { Config } from "wagmi";
import BurnerLoansCollateralAbi from "@/abis/BurnerLoansCollateral";
import BurnerLoansDebtAbi from "@/abis/BurnerLoansDebt";
import type { SequenceCall } from "./useTxSequence";
import { withFeeBuffer } from "./burner-math";

/**
 * Calldata builders for borrower actions. Core pulls every token (collateral, fees and OHM
 * repayments), so Core is the spender for all approvals. No referrer is passed.
 */
export const burnerCalls = {
  approve: (token: Address, spender: Address, amount: bigint): SequenceCall => ({
    address: token,
    abi: erc20Abi as Abi,
    functionName: "approve",
    args: [spender, amount],
  }),
  deposit: (
    collateral: Address,
    asset: Address,
    amount: bigint,
    borrower: Address,
  ): SequenceCall => ({
    address: collateral,
    abi: BurnerLoansCollateralAbi as Abi,
    functionName: "depositCollateral",
    args: [asset, amount, borrower],
  }),
  withdraw: (
    collateral: Address,
    asset: Address,
    amount: bigint,
    borrower: Address,
  ): SequenceCall => ({
    address: collateral,
    abi: BurnerLoansCollateralAbi as Abi,
    functionName: "withdrawCollateral",
    args: [asset, amount, borrower, borrower],
  }),
  borrow: (
    debt: Address,
    asset: Address,
    amount: bigint,
    borrower: Address,
    maxFee: bigint,
  ): SequenceCall => ({
    address: debt,
    abi: BurnerLoansDebtAbi as Abi,
    functionName: "borrow",
    args: [asset, amount, borrower, borrower, maxFee, zeroAddress],
  }),
  repay: (debt: Address, asset: Address, amount: bigint, borrower: Address): SequenceCall => ({
    address: debt,
    abi: BurnerLoansDebtAbi as Abi,
    functionName: "repay",
    args: [asset, amount, borrower],
  }),
  extend: (
    debt: Address,
    asset: Address,
    borrower: Address,
    terms: number,
    maxFee: bigint,
  ): SequenceCall => ({
    address: debt,
    abi: BurnerLoansDebtAbi as Abi,
    functionName: "extend",
    args: [asset, borrower, terms, maxFee, zeroAddress],
  }),
};

const MAX_UINT = 2n ** 256n - 1n;

/** Fresh borrow fee quote (collateral units) against the on-chain position. */
export async function quoteBorrowFee(
  config: Config,
  debt: Address,
  asset: Address,
  amount: bigint,
  borrower: Address,
): Promise<bigint> {
  const preview = await readContract(config, {
    address: debt,
    abi: BurnerLoansDebtAbi,
    functionName: "previewBorrow",
    args: [asset, amount, borrower, borrower, MAX_UINT, zeroAddress],
  });
  return withFeeBuffer(preview.fee);
}

/** Fresh extension fee quote (collateral units). */
export async function quoteExtendFee(
  config: Config,
  debt: Address,
  asset: Address,
  borrower: Address,
  terms: number,
): Promise<bigint> {
  const preview = await readContract(config, {
    address: debt,
    abi: BurnerLoansDebtAbi,
    functionName: "previewExtend",
    args: [asset, borrower, terms, MAX_UINT, zeroAddress],
  });
  return withFeeBuffer(preview.fee);
}

export function isFeeFree(fee?: {
  baseFeeBps: number;
  preKinkSlopeBps: number;
  postKinkSlopeBps: number;
}) {
  return !!fee && fee.baseFeeBps === 0 && fee.preKinkSlopeBps === 0 && fee.postKinkSlopeBps === 0;
}

import { useState, useEffect } from "react";
import { parseUnits } from "viem";
import { useAccount } from "wagmi";
import { formatTokenAmount } from "@/lib/math";
import { useMonoCoolerPosition } from "./useMonoCoolerPosition";
import { useTokenBalance } from "@/lib/hooks/useTokenBalance";
import { WAD, wmul, wdiv, pctToWad } from "@/lib/math";
import { computeLiquidationDate } from "./cooler-math";

const ZERO = 0n;
const MIN_DEBT = parseUnits("1000", 18);

interface UseMonoCoolerCalculationsProps {
  loan?: {
    debt: bigint;
    collateral: bigint;
  };
  isRepayMode: boolean;
}

export type MonoCoolerCalculations = ReturnType<typeof useMonoCoolerCalculations>;

export function useMonoCoolerCalculations({ loan, isRepayMode }: UseMonoCoolerCalculationsProps) {
  const { address } = useAccount();
  const { position } = useMonoCoolerPosition();
  const { balance: walletCollateral } = useTokenBalance(position?.collateralAddress, address);

  const hourlyInterestRate = position?.interestRateBps
    ? position.interestRateBps / 10000 / 8760
    : 0;

  const [collateralAmount, setCollateralAmount] = useState(ZERO);
  const [borrowAmount, setBorrowAmount] = useState<bigint>(ZERO);
  const [ltvPercentage, setLtvPercentage] = useState(100);

  // Reset form state when switching between borrow and repay tabs.
  // biome-ignore lint/correctness/useExhaustiveDependencies: isRepayMode is the reset trigger
  useEffect(() => {
    setCollateralAmount(ZERO);
    setBorrowAmount(ZERO);
    setLtvPercentage(100);
  }, [isRepayMode]);

  const currentDebt = loan?.debt ?? ZERO;

  // Debt keeps accruing between reading it and the borrow being mined, so a
  // max borrow holds back an hour of interest to avoid reverting.
  let oneHourInterest = ZERO;
  if (currentDebt > ZERO && hourlyInterestRate > 0) {
    const rateWad = parseUnits(hourlyInterestRate.toFixed(18), 18);
    oneHourInterest = wmul(currentDebt, rateWad);
  }

  // Borrowable on the whole position (existing + new collateral) at `pct`% of the
  // origination limit, net of existing debt. The collateral auto-fill, the slider, the
  // borrow validation and the Max button all use this, so they always agree. Existing
  // debt can sit above the limit (interest accrues while the limit is flat), which
  // shrinks the room.
  const borrowableAt = (newCollateral: bigint, pct: number): bigint => {
    if (!position?.maxOriginationLtv) return ZERO;
    const totalCollateral = (loan?.collateral ?? ZERO) + newCollateral;
    const limit = wmul(wmul(totalCollateral, position.maxOriginationLtv), pctToWad(pct));
    const reserved = currentDebt + (pct >= 100 ? oneHourInterest : ZERO);
    return limit > reserved ? limit - reserved : ZERO;
  };

  // Max potential borrow amount (includes any new collateral being added)
  const maxPotentialBorrowAmount = position?.maxOriginationLtv
    ? wmul((loan?.collateral ?? ZERO) + collateralAmount, position.maxOriginationLtv)
    : ZERO;

  // Collateral to be released (repay mode only releases proportional to repayment)
  let collateralToBeReleased = ZERO;
  if (loan && position?.maxOriginationLtv) {
    if (isRepayMode) {
      const repaymentRatio = loan.debt > ZERO ? wdiv(borrowAmount, loan.debt) : WAD;
      const maxCollateralToWithdraw = wmul(loan.collateral, repaymentRatio);
      const withdrawRatio = pctToWad(ltvPercentage);
      collateralToBeReleased = wmul(maxCollateralToWithdraw, withdrawRatio);
    } else if (loan.debt === ZERO) {
      collateralToBeReleased = loan.collateral;
    } else {
      const repaymentRatio = wdiv(borrowAmount, loan.debt);
      collateralToBeReleased = wmul(loan.collateral, repaymentRatio);
    }
  }

  // Liquidation threshold reflects collateral after the pending action.
  // In repay mode that's the post-withdraw amount (slider-aware), so reducing
  // debt without withdrawing pushes the liquidation date out.
  let liquidationThreshold = ZERO;
  if (position?.liquidationLtv) {
    if (isRepayMode && loan) {
      const remainingCollateral = loan.collateral - collateralToBeReleased;
      liquidationThreshold = wmul(remainingCollateral, position.liquidationLtv);
    } else {
      const totalCollateral = (loan?.collateral ?? ZERO) + collateralAmount;
      liquidationThreshold = wmul(totalCollateral, position.liquidationLtv);
    }
  }

  let projectedDebt: bigint;
  if (isRepayMode) {
    projectedDebt = currentDebt > borrowAmount ? currentDebt - borrowAmount : ZERO;
  } else if (!loan) {
    projectedDebt = borrowAmount;
  } else {
    projectedDebt = currentDebt + borrowAmount;
  }

  let projectedCollateral: bigint;
  if (isRepayMode) {
    if (!loan) {
      projectedCollateral = ZERO;
    } else {
      const remaining = loan.collateral - collateralToBeReleased;
      projectedCollateral = remaining > ZERO ? remaining : ZERO;
    }
  } else if (!loan) {
    projectedCollateral = collateralAmount;
  } else {
    projectedCollateral = loan.collateral + collateralAmount;
  }

  // Max borrow for the collateral entered (used to validate the borrow amount).
  const additionalBorrowingAvailable = borrowableAt(collateralAmount, 100);

  // Max borrow if the whole wallet gOHM balance is added (shown as Available and
  // applied by the Borrow Max button).
  const maxBorrowWithWallet = borrowableAt(walletCollateral ?? ZERO, 100);

  // Borrow capacity remaining after the pending action (slider-aware in repay).
  const projectedMaxBorrow = position?.maxOriginationLtv
    ? wmul(projectedCollateral, position.maxOriginationLtv)
    : ZERO;
  const remainingBorrowingAvailable =
    projectedMaxBorrow > projectedDebt ? projectedMaxBorrow - projectedDebt : ZERO;

  const projectedLiquidationDate = computeLiquidationDate(
    projectedDebt,
    liquidationThreshold,
    position?.interestRateWad ?? 0n,
  );

  const isBelowMinDebt = projectedDebt > ZERO && projectedDebt < MIN_DEBT;

  const handleLtvChange = (value: number) => {
    if (isRepayMode) {
      handleRepayLtvChange(value);
    } else {
      handleBorrowLtvChange(value);
    }
  };

  const handleRepayLtvChange = (value: number) => {
    if (!position?.maxOriginationLtv || !loan) return;
    setLtvPercentage(value);
  };

  const handleBorrowLtvChange = (value: number) => {
    if (!position?.maxOriginationLtv || hourlyInterestRate === 0) return;

    const maxLtv = position.maxOriginationLtv;

    if (loan) {
      const existingCollateral = loan.collateral;
      const totalCollateral = existingCollateral + collateralAmount;

      const minLtvPct = formatTokenAmount(wdiv(currentDebt, wmul(totalCollateral, maxLtv))) * 100;
      const adjustedValue = Math.max(value, minLtvPct);
      setLtvPercentage(adjustedValue);

      if (adjustedValue <= minLtvPct) {
        setBorrowAmount(ZERO);
        return;
      }

      setBorrowAmount(borrowableAt(collateralAmount, adjustedValue));
    } else {
      setLtvPercentage(value);
      setBorrowAmount(borrowableAt(collateralAmount, value));
    }
  };

  const handleCollateralChange = (value: bigint) => {
    setCollateralAmount(value);
    if (position?.maxOriginationLtv && !isRepayMode) {
      setBorrowAmount(borrowableAt(value, ltvPercentage));
    }
  };

  // Borrow Max: add the whole wallet gOHM balance and borrow the most it supports.
  const handleMaxBorrow = () => {
    if (isRepayMode || !position?.maxOriginationLtv) return;
    const collateral = walletCollateral ?? ZERO;
    setCollateralAmount(collateral);
    setLtvPercentage(100);
    setBorrowAmount(borrowableAt(collateral, 100));
  };

  const handleDebtChange = (value: bigint) => {
    if (isRepayMode) {
      const maxRepayment = currentDebt;
      setBorrowAmount(value > maxRepayment ? maxRepayment : value);
      return;
    }

    setBorrowAmount(value);

    if (!position?.maxOriginationLtv) return;
    const maxLtv = position.maxOriginationLtv;

    if (loan) {
      const totalCollateral = loan.collateral + collateralAmount;
      const totalDebt = currentDebt + value;
      const newLtvPct = formatTokenAmount(wdiv(totalDebt, wmul(totalCollateral, maxLtv))) * 100;
      setLtvPercentage(Math.min(newLtvPct, 100));
    } else if (collateralAmount > ZERO) {
      const newLtvPct = formatTokenAmount(wdiv(value, wmul(collateralAmount, maxLtv))) * 100;
      setLtvPercentage(Math.min(newLtvPct, 100));
    }
  };

  const resetState = () => {
    setCollateralAmount(ZERO);
    setBorrowAmount(ZERO);
    setLtvPercentage(100);
  };

  return {
    collateralAmount,
    borrowAmount,
    ltvPercentage,

    currentDebt,
    maxPotentialBorrowAmount,
    liquidationThreshold,
    collateralToBeReleased,
    oneHourInterest,
    projectedDebt,
    projectedCollateral,
    projectedLiquidationDate,
    additionalBorrowingAvailable,
    maxBorrowWithWallet,
    remainingBorrowingAvailable,
    isBelowMinDebt,

    handleLtvChange,
    handleCollateralChange,
    handleDebtChange,
    handleMaxBorrow,
    resetState,
  };
}

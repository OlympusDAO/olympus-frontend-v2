import { describe, it, expect, vi, beforeEach } from "vitest";
import { parseUnits } from "viem";
import { act } from "@testing-library/react";
import { renderHookWithProviders } from "@/test/test-utils";
import { useMonoCoolerCalculations } from "../useMonoCoolerCalculations";

// Mock wagmi
vi.mock("wagmi", () => ({
  useAccount: () => ({ address: "0x1234567890abcdef1234567890abcdef12345678" }),
  useChainId: () => 1,
  useReadContracts: () => ({
    data: undefined,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    queryKey: [],
  }),
  useReadContract: () => ({ data: undefined }),
  usePublicClient: () => null,
}));

const mockPosition = {
  collateral: parseUnits("10", 18),
  currentDebt: parseUnits("5000", 18),
  maxOriginationDebtAmount: parseUnits("7000", 18),
  liquidationDebtAmount: parseUnits("8500", 18),
  healthFactor: parseUnits("1.7", 18),
  currentLtv: parseUnits("0.5", 18),
  totalDelegated: 0n,
  numDelegateAddresses: 0n,
  maxDelegateAddresses: 10n,
  interestRateWad: parseUnits("0.04879", 18),
  interestRateBps: 500,
  maxOriginationLtv: parseUnits("0.7", 18),
  liquidationLtv: parseUnits("0.85", 18),
  debtAssetName: "USDS",
  collateralAssetName: "gOHM",
  debtAddress: "0xdebt" as `0x${string}`,
  collateralAddress: "0xcollateral" as `0x${string}`,
  borrowsPaused: false,
  isActive: true,
  isEnabled: true,
  projectedLiquidationDate: null,
};

// Mock useMonoCoolerPosition
vi.mock("../useMonoCoolerPosition", () => ({
  useMonoCoolerPosition: () => ({
    position: mockPosition,
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    queryKey: ["test"],
  }),
}));

// Mock useTokenBalance
vi.mock("@/lib/hooks/useTokenBalance", () => ({
  useTokenBalance: () => ({ balance: parseUnits("100", 18) }),
}));

describe("useMonoCoolerCalculations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("initial state (no existing loan, borrow mode)", () => {
    it("starts with zero amounts and 100% LTV", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ isRepayMode: false }),
      );

      expect(result.current.collateralAmount).toBe(0n);
      expect(result.current.borrowAmount).toBe(0n);
      expect(result.current.ltvPercentage).toBe(100);
    });

    it("currentDebt is zero with no loan", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ isRepayMode: false }),
      );

      expect(result.current.currentDebt).toBe(0n);
    });

    it("isBelowMinDebt is false when no amounts entered", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ isRepayMode: false }),
      );

      expect(result.current.isBelowMinDebt).toBe(false);
    });
  });

  describe("handleCollateralChange", () => {
    it("updates collateral and recalculates borrow amount", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ isRepayMode: false }),
      );

      act(() => {
        result.current.handleCollateralChange(parseUnits("10", 18));
      });

      expect(result.current.collateralAmount).toBe(parseUnits("10", 18));
      // At 100% LTV with 0.7 maxOriginationLtv:
      // borrowAmount = 10 * 0.7 * 1.0 = 7 (minus small interest buffer)
      expect(result.current.borrowAmount).toBeGreaterThan(0n);
      expect(result.current.borrowAmount).toBeLessThanOrEqual(parseUnits("7", 18));
    });
  });

  describe("handleDebtChange", () => {
    it("updates borrow amount and LTV percentage", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ isRepayMode: false }),
      );

      // First set collateral
      act(() => {
        result.current.handleCollateralChange(parseUnits("10", 18));
      });

      // Then manually set borrow amount
      act(() => {
        result.current.handleDebtChange(parseUnits("3.5", 18));
      });

      expect(result.current.borrowAmount).toBe(parseUnits("3.5", 18));
      // LTV should update: 3.5 / (10 * 0.7) = 0.5 = 50%
      expect(result.current.ltvPercentage).toBeCloseTo(50, 0);
    });
  });

  describe("repay mode", () => {
    const existingLoan = {
      debt: parseUnits("5000", 18),
      collateral: parseUnits("10", 18),
    };

    it("initializes borrowAmount to zero in repay mode", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ loan: existingLoan, isRepayMode: true }),
      );

      expect(result.current.borrowAmount).toBe(0n);
    });

    it("caps repay amount at current debt", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ loan: existingLoan, isRepayMode: true }),
      );

      act(() => {
        result.current.handleDebtChange(parseUnits("999999", 18));
      });

      // Should be capped at current debt
      expect(result.current.borrowAmount).toBe(existingLoan.debt);
    });

    it("calculates collateral to be released on full repay", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ loan: existingLoan, isRepayMode: true }),
      );

      // Set repay amount to full debt
      act(() => {
        result.current.handleDebtChange(existingLoan.debt);
      });

      // Full repay at 100% LTV → all collateral released
      expect(result.current.collateralToBeReleased).toBe(existingLoan.collateral);
    });

    it("projects zero debt on full repay", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ loan: existingLoan, isRepayMode: true }),
      );

      // Set repay amount to full debt
      act(() => {
        result.current.handleDebtChange(existingLoan.debt);
      });

      // Full repay → projected debt = 0
      expect(result.current.projectedDebt).toBe(0n);
    });
  });

  describe("resetState", () => {
    it("resets all state to initial values", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ isRepayMode: false }),
      );

      // Change state
      act(() => {
        result.current.handleCollateralChange(parseUnits("5", 18));
      });

      expect(result.current.collateralAmount).toBe(parseUnits("5", 18));

      // Reset
      act(() => {
        result.current.resetState();
      });

      expect(result.current.collateralAmount).toBe(0n);
      expect(result.current.borrowAmount).toBe(0n);
      expect(result.current.ltvPercentage).toBe(100);
    });
  });

  describe("projected values with existing loan", () => {
    const existingLoan = {
      debt: parseUnits("5000", 18),
      collateral: parseUnits("10", 18),
    };

    it("projects debt as current + new borrow in borrow mode", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ loan: existingLoan, isRepayMode: false }),
      );

      // projectedDebt = currentDebt + borrowAmount
      expect(result.current.projectedDebt).toBe(existingLoan.debt + result.current.borrowAmount);
    });

    it("projects collateral as existing + new in borrow mode", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ loan: existingLoan, isRepayMode: false }),
      );

      act(() => {
        result.current.handleCollateralChange(parseUnits("2", 18));
      });

      expect(result.current.projectedCollateral).toBe(
        existingLoan.collateral + parseUnits("2", 18),
      );
    });

    it("additionalBorrowingAvailable reflects max - current", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ loan: existingLoan, isRepayMode: false }),
      );

      // maxPotentialBorrowAmount = 10 * 0.7 = 7 USDS (in WAD)
      // currentDebt = 5000 USDS
      // additional = 7 - 5000 = negative → 0 (since loan collateral is 10 gOHM worth ~7000 USDS at 0.7 LTV)
      const maxBorrow = result.current.maxPotentialBorrowAmount;
      const expected = maxBorrow > existingLoan.debt ? maxBorrow - existingLoan.debt : 0n;
      expect(result.current.additionalBorrowingAvailable).toBe(expected);
    });
  });

  // Available (what the Borrow Max button fills), the collateral auto-fill and the
  // 100% slider must all land on the same amount, or Max appears to "lower" the borrow.
  describe("max borrow agrees across Available, collateral auto-fill and slider", () => {
    const ONE = parseUnits("1", 18);
    const ltv = mockPosition.maxOriginationLtv; // 0.7 USDS per gOHM
    const hourInterest = (debt: bigint) =>
      (debt * parseUnits((500 / 10000 / 8760).toFixed(18), 18)) / 10n ** 18n;

    it("no loan: Available follows the collateral entered, not the wallet balance", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ isRepayMode: false }),
      );

      // Wallet holds 100 gOHM (mocked); nothing entered yet, so nothing is borrowable.
      expect(result.current.additionalBorrowingAvailable).toBe(0n);

      act(() => {
        result.current.handleCollateralChange(ONE);
      });

      expect(result.current.additionalBorrowingAvailable).toBe(ltv);
      expect(result.current.borrowAmount).toBe(result.current.additionalBorrowingAvailable);
    });

    it("loan with spare room: collateral auto-fill includes the existing room", () => {
      // 10 gOHM can originate 7 USDS; 5 borrowed leaves 2 of room.
      const loan = { collateral: parseUnits("10", 18), debt: parseUnits("5", 18) };
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ loan, isRepayMode: false }),
      );

      act(() => {
        result.current.handleCollateralChange(ONE);
      });

      const expected = parseUnits("7.7", 18) - loan.debt - hourInterest(loan.debt);
      expect(result.current.additionalBorrowingAvailable).toBe(expected);
      expect(result.current.borrowAmount).toBe(expected);
    });

    it("loan over the origination limit: auto-fill does not exceed Available", () => {
      // 10 gOHM can originate 7 USDS; interest has pushed debt to 7.25.
      const loan = { collateral: parseUnits("10", 18), debt: parseUnits("7.25", 18) };
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ loan, isRepayMode: false }),
      );

      act(() => {
        result.current.handleCollateralChange(ONE);
      });

      const expected = parseUnits("7.7", 18) - loan.debt - hourInterest(loan.debt);
      expect(result.current.additionalBorrowingAvailable).toBe(expected);
      expect(result.current.borrowAmount).toBe(expected);
      expect(result.current.borrowAmount).toBeLessThan(ltv);
    });

    it("loan: slider at 100% lands on Available", () => {
      const loan = { collateral: parseUnits("10", 18), debt: parseUnits("5", 18) };
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ loan, isRepayMode: false }),
      );

      act(() => {
        result.current.handleCollateralChange(ONE);
      });
      act(() => {
        result.current.handleLtvChange(50);
      });
      act(() => {
        result.current.handleLtvChange(100);
      });

      expect(result.current.borrowAmount).toBe(result.current.additionalBorrowingAvailable);
    });

    it("no loan: Max adds the whole wallet gOHM and borrows the most it supports", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ isRepayMode: false }),
      );
      const wallet = parseUnits("100", 18); // mocked wallet gOHM balance

      expect(result.current.maxBorrowWithWallet).toBe(parseUnits("70", 18));

      act(() => {
        result.current.handleMaxBorrow();
      });

      expect(result.current.collateralAmount).toBe(wallet);
      expect(result.current.borrowAmount).toBe(parseUnits("70", 18));
      expect(result.current.borrowAmount).toBe(result.current.additionalBorrowingAvailable);
    });

    it("loan over the limit: Max nets the existing debt and adds the wallet gOHM", () => {
      const loan = { collateral: parseUnits("10", 18), debt: parseUnits("7.25", 18) };
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ loan, isRepayMode: false }),
      );

      // (10 + 100) * 0.7 - 7.25 - 1h interest
      const expected = parseUnits("77", 18) - loan.debt - hourInterest(loan.debt);
      expect(result.current.maxBorrowWithWallet).toBe(expected);

      act(() => {
        result.current.handleMaxBorrow();
      });

      expect(result.current.collateralAmount).toBe(parseUnits("100", 18));
      expect(result.current.borrowAmount).toBe(expected);
      expect(result.current.borrowAmount).toBe(result.current.additionalBorrowingAvailable);
    });

    it("no loan: slider at 100% lands on Available", () => {
      const { result } = renderHookWithProviders(() =>
        useMonoCoolerCalculations({ isRepayMode: false }),
      );

      act(() => {
        result.current.handleCollateralChange(ONE);
      });
      act(() => {
        result.current.handleLtvChange(50);
      });
      act(() => {
        result.current.handleLtvChange(100);
      });

      expect(result.current.borrowAmount).toBe(result.current.additionalBorrowingAvailable);
    });
  });
});

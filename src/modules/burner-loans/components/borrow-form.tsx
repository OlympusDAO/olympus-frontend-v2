import { useMemo, useState } from "react";
import { useLockPanelWhile } from "./panel-lock";
import { useAccount, useConfig, useReadContract } from "wagmi";
import { zeroAddress } from "viem";
import BurnerLoansDebtAbi from "@/abis/BurnerLoansDebt";
import { Button } from "@/components/ui/button";
import { TokenBigInput } from "@/components/ui/token-big-input";
import { useTokenAllowance } from "@/lib/hooks/useTokenAllowance";
import { useTokenBalance } from "@/lib/hooks/useTokenBalance";
import { useBurnerLoansContracts } from "@/lib/hooks/burner-loans/useBurnerLoansContracts";
import type { BurnerMarket } from "@/lib/hooks/burner-loans/useBurnerLoansMarkets";
import type { BurnerPosition } from "@/lib/hooks/burner-loans/useBurnerLoansPositions";
import { useTxSequence, type SequenceStep } from "@/lib/hooks/burner-loans/useTxSequence";
import { burnerCalls, isFeeFree, quoteBorrowFee } from "@/lib/hooks/burner-loans/burner-calls";
import {
  healthFactor,
  maxPrincipalForCollateral,
  liquidationOhmPrice,
  withFeeBuffer,
} from "@/lib/hooks/burner-loans/burner-math";
import { cn } from "@/lib/utils";
import { BurnerTxDialog } from "./burner-tx-dialog";
import { ProjectedPosition } from "./projected-position";
import { PriceRiskChart } from "./price-risk-chart";
import { tokenFor, ohmToken } from "./tokens";
import {
  formatAmount,
  formatDateTimeUtc,
  formatHealth,
  formatOhm,
  formatUsd,
  parseAmount,
  termDays,
  toInputValue,
  toRoundedInputValue,
} from "../utils/format";

const MAX_UINT = 2n ** 256n - 1n;
const PRESETS = [50, 75, 90] as const;

/**
 * Open a loan, or borrow more against an existing one. Adding collateral is part of the
 * same flow: approve → deposit → borrow. Borrowing more keeps the stored due date.
 */
export function BorrowForm({
  market,
  position,
  roomOhm,
  now,
}: {
  market: BurnerMarket;
  position?: BurnerPosition;
  roomOhm: bigint;
  now: number;
}) {
  const { address: account } = useAccount();
  const wagmiConfig = useConfig();
  const { core, collateral: collateralAddr, debt } = useBurnerLoansContracts();
  const [collateralInput, setCollateralInput] = useState("");
  const [borrowInput, setBorrowInput] = useState("");
  const [open, setOpen] = useState(false);
  useLockPanelWhile(open);
  const [acknowledged, setAcknowledged] = useState(false);

  const { balance } = useTokenBalance(market.asset, account);
  const { allowance } = useTokenAllowance(market.asset, account, core);

  const existingCollateral = position?.collateral ?? 0n;
  const existingDebt = position?.debtOhm ?? 0n;
  const isNewLoan = existingDebt === 0n;
  const add = parseAmount(collateralInput, market.decimals);
  const borrowAmount = parseAmount(borrowInput, 9);
  const projectedCollateral = existingCollateral + add;
  const projectedDebt = existingDebt + borrowAmount;

  const prices = market.prices;
  const limit = useMemo(() => {
    if (!prices) return 0n;
    const total = maxPrincipalForCollateral(projectedCollateral, prices, market.risk);
    const byHealth = total > existingDebt ? total - existingDebt : 0n;
    return byHealth < roomOhm ? byHealth : roomOhm;
  }, [prices, projectedCollateral, market.risk, existingDebt, roomOhm]);

  const feeFree = isFeeFree(market.feeConfig);
  // Previews need the collateral already on-chain, so quote only when none is being added.
  const { data: preview } = useReadContract({
    address: debt,
    abi: BurnerLoansDebtAbi,
    functionName: "previewBorrow",
    args: [market.asset, borrowAmount, account!, account!, MAX_UINT, zeroAddress],
    query: {
      enabled:
        !!debt &&
        !!account &&
        !feeFree &&
        add === 0n &&
        borrowAmount > 0n &&
        existingCollateral > 0n,
    },
  });
  const fee = feeFree ? 0n : preview?.fee;
  const maturity = isNewLoan ? now + market.config.termLength : position?.maturity;

  const validation = useMemo(() => {
    if (!account) return { label: "Connect wallet", ok: false };
    if (!market.config.originationsEnabled) return { label: "New borrowing is paused", ok: false };
    if (add === 0n && borrowAmount === 0n) return { label: "Enter an amount", ok: false };
    if (balance !== undefined && add > balance)
      return { label: `Not enough ${market.symbol}`, ok: false };
    if (projectedCollateral === 0n) return { label: `Add ${market.symbol} first`, ok: false };
    // Without a price only a deposit can go through; the limit can't be computed.
    if (!prices && borrowAmount > 0n) return { label: "Prices unavailable", ok: false };
    if (borrowAmount > limit) return { label: "Over your limit", ok: false };
    if (isNewLoan && borrowAmount === 0n) return { label: "Enter an amount to borrow", ok: false };
    return { label: isNewLoan ? "Review loan" : "Review", ok: true };
  }, [account, market, prices, add, borrowAmount, balance, projectedCollateral, limit, isNewLoan]);

  // Steps are built when the dialog opens and frozen while it's open, so allowance refreshes
  // after an approval don't reshuffle them.
  // biome-ignore lint/correctness/useExhaustiveDependencies: rebuilt only on open/close
  const steps: SequenceStep[] = useMemo(() => {
    if (!account || !core || !collateralAddr || !debt) return [];
    const list: SequenceStep[] = [];
    const feeApproval = fee !== undefined ? withFeeBuffer(fee) : 0n;
    if (add > 0n) {
      list.push({
        key: "approve-collateral",
        title: `Approve ${market.symbol}`,
        badges: [{ label: `${formatAmount(add, market.decimals)} ${market.symbol}` }],
        done: allowance !== undefined && allowance >= add + feeApproval,
        call: () => burnerCalls.approve(market.asset, core, add + feeApproval),
      });
      list.push({
        key: "deposit",
        title: `Deposit ${market.symbol}`,
        call: () => burnerCalls.deposit(collateralAddr, market.asset, add, account),
      });
    }
    if (!feeFree && fee === undefined && borrowAmount > 0n) {
      // Fee becomes quotable once the deposit is on-chain.
      list.push({
        key: "approve-fee",
        title: `Approve ${market.symbol} fee`,
        call: async () =>
          burnerCalls.approve(
            market.asset,
            core,
            await quoteBorrowFee(wagmiConfig, debt, market.asset, borrowAmount, account),
          ),
      });
    } else if (fee !== undefined && fee > 0n && add === 0n) {
      list.push({
        key: "approve-fee",
        title: `Approve ${market.symbol} fee`,
        done: allowance !== undefined && allowance >= feeApproval,
        call: () => burnerCalls.approve(market.asset, core, feeApproval),
      });
    }
    if (borrowAmount > 0n) {
      list.push({
        key: "borrow",
        title: `Borrow ${formatOhm(borrowAmount)} OHM`,
        call: async () =>
          burnerCalls.borrow(
            debt,
            market.asset,
            borrowAmount,
            account,
            feeFree
              ? 0n
              : await quoteBorrowFee(wagmiConfig, debt, market.asset, borrowAmount, account),
          ),
      });
    }
    return list;
  }, [open]);

  const sequence = useTxSequence(steps);

  const close = () => {
    if (sequence.isComplete) {
      setCollateralInput("");
      setBorrowInput("");
      setAcknowledged(false);
      sequence.reset();
    }
    setOpen(false);
  };

  const health = prices
    ? healthFactor(projectedCollateral, projectedDebt, prices, market.risk)
    : undefined;
  const liquidation = prices
    ? liquidationOhmPrice(projectedCollateral, projectedDebt, prices, market.risk)
    : undefined;
  const usedPct =
    limit > 0n && borrowAmount > 0n ? Number((borrowAmount * 1000n) / (limit + 0n)) / 10 : 0;
  const over = borrowAmount > limit ? borrowAmount - limit : 0n;
  const collateralToken = tokenFor(market, balance);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div data-slot="burner-borrow-form" className="flex flex-col gap-4">
        <TokenBigInput
          label={isNewLoan ? "Deposit" : "Add collateral (optional)"}
          token={collateralToken}
          value={collateralInput}
          onChange={setCollateralInput}
          onMax={() =>
            balance !== undefined && setCollateralInput(toInputValue(balance, market.decimals))
          }
        />
        <TokenBigInput
          label={isNewLoan ? "Borrow" : "Borrow more"}
          balanceLabel="Limit"
          token={ohmToken(limit, market)}
          value={borrowInput}
          onChange={setBorrowInput}
          onMax={() => setBorrowInput(toInputValue(limit, 9))}
        />
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((pct) => (
            <Button
              key={pct}
              size="xs"
              variant="secondary"
              disabled={limit === 0n}
              onClick={() => setBorrowInput(toRoundedInputValue((limit * BigInt(pct)) / 100n, 9))}
            >
              {pct}%
            </Button>
          ))}
          {borrowAmount > 0n && limit > 0n && (
            <span className={cn("ml-auto text-xs", over > 0n ? "text-red" : "text-secondary-t")}>
              {usedPct.toFixed(0)}% of your limit
            </span>
          )}
        </div>
        {!prices && (
          <p className="text-sm text-yellow">
            {isNewLoan
              ? "OHM's price is unavailable right now, so new loans are paused."
              : "OHM's price is unavailable right now, so borrowing more is paused. You can still add collateral and repay."}
          </p>
        )}
        {prices && over > 0n && (
          <p className="text-sm text-red">
            That's {formatOhm(over)} OHM over your limit. Add collateral or borrow less.
          </p>
        )}
        {!isNewLoan && position && (
          <p className="text-xs/5 text-secondary-t">
            Borrowing more keeps your due date and is charged for the time left until then
            {feeFree ? " (0% today)" : ""}.
          </p>
        )}
        <Button
          size="lg"
          className="w-full"
          disabled={!validation.ok}
          onClick={() => setOpen(true)}
        >
          {validation.label}
        </Button>
      </div>

      <ProjectedPosition
        market={market}
        collateral={projectedCollateral}
        debtOhm={projectedDebt}
        maturity={maturity}
        now={now}
        fee={fee}
        footnotes={
          <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-4 text-xs/5 text-secondary-t">
            <li>
              Unpaid at the due date means all collateral can be liquidated, even if the loan is
              healthy.
            </li>
            <li>
              Your {market.symbol} is held in its yield vault. That yield goes to the protocol.
            </li>
          </ul>
        }
      />

      <div className="lg:col-span-2">
        <PriceRiskChart
          market={market}
          collateral={projectedCollateral}
          debtOhm={projectedDebt}
          before={
            position?.hasLoan
              ? { collateral: position.collateral, debtOhm: position.debtOhm }
              : undefined
          }
        />
      </div>

      <BurnerTxDialog
        open={open}
        onClose={close}
        title={isNewLoan ? "Review loan" : "Review"}
        headline={
          maturity && borrowAmount > 0n
            ? {
                label: "Due date",
                value: formatDateTimeUtc(maturity),
                sub: isNewLoan
                  ? `${termDays(market.config.termLength)}-day term. Extend before then to keep the loan.`
                  : "Unchanged",
              }
            : undefined
        }
        rows={[
          ...(add > 0n
            ? [
                {
                  label: "Deposit",
                  value: `${formatAmount(add, market.decimals)} ${market.symbol}`,
                },
              ]
            : []),
          ...(borrowAmount > 0n
            ? [{ label: "Borrow", value: `${formatOhm(borrowAmount)} OHM`, emphasis: true }]
            : []),
          { label: "Health factor", value: formatHealth(health) },
          {
            label: "Liquidated if OHM reaches",
            value: liquidation
              ? liquidation.belowBackingFloor
                ? "Any price"
                : formatUsd(liquidation.price)
              : "—",
          },
          {
            label: "Fee",
            value:
              fee === undefined
                ? "Quoted before you sign"
                : `${formatAmount(fee, market.decimals)} ${market.symbol}`,
          },
        ]}
        notice="Fees aren't refunded if you repay early."
        acknowledgement={
          isNewLoan && maturity
            ? {
                label: `I understand there's no grace period. If this loan isn't repaid or extended by ${formatDateTimeUtc(maturity)}, all of my collateral can be liquidated.`,
                checked: acknowledged,
                onChange: setAcknowledged,
              }
            : undefined
        }
        sequence={sequence}
        success={{
          title: borrowAmount > 0n ? "Loan opened" : "Collateral added",
          description:
            borrowAmount > 0n && maturity
              ? `${formatOhm(borrowAmount)} OHM is in your wallet. Repay or extend by ${formatDateTimeUtc(maturity)}.`
              : "Your collateral is deposited.",
        }}
      />
    </div>
  );
}

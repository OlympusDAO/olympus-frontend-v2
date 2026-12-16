import { useId, useMemo, useState } from "react";
import { useLockPanelWhile } from "./panel-lock";
import { useAccount } from "wagmi";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TokenBigInput } from "@/components/ui/token-big-input";
import { useTokenAllowance } from "@/lib/hooks/useTokenAllowance";
import { useTokenBalance } from "@/lib/hooks/useTokenBalance";
import { useBurnerLoansContracts } from "@/lib/hooks/burner-loans/useBurnerLoansContracts";
import type { BurnerPosition } from "@/lib/hooks/burner-loans/useBurnerLoansPositions";
import { useTxSequence, type SequenceStep } from "@/lib/hooks/burner-loans/useTxSequence";
import { burnerCalls } from "@/lib/hooks/burner-loans/burner-calls";
import { healthFactor } from "@/lib/hooks/burner-loans/burner-math";
import { getTokenAddress, TokenName } from "@/lib/tokens";
import { BurnerTxDialog } from "./burner-tx-dialog";
import { ProjectedPosition } from "./projected-position";
import { PriceRiskChart } from "./price-risk-chart";
import { ohmToken } from "./tokens";
import {
  formatAmount,
  formatHealth,
  formatOhm,
  parseAmount,
  toInputValue,
  toRoundedInputValue,
} from "../utils/format";

const PRESETS = [25, 50, 100] as const;

/** Repay OHM; a full repayment can withdraw all collateral in the same flow. */
export function RepayForm({
  position,
  now,
  chainId,
}: {
  position: BurnerPosition;
  now: number;
  chainId: number;
}) {
  const { market } = position;
  const { address: account } = useAccount();
  const { core, collateral: collateralAddr, debt } = useBurnerLoansContracts();
  const ohm = getTokenAddress(TokenName.OHM, chainId);
  const { balance } = useTokenBalance(ohm, account);
  const { allowance } = useTokenAllowance(ohm!, account, core);

  const [input, setInput] = useState("");
  const [withdrawAll, setWithdrawAll] = useState(true);
  const [open, setOpen] = useState(false);
  useLockPanelWhile(open);
  const withdrawId = useId();

  const amount = parseAmount(input, 9);
  const isFull = amount > 0n && amount === position.debtOhm;
  const withdraw = isFull && withdrawAll && position.collateral > 0n;
  const remainingDebt = amount <= position.debtOhm ? position.debtOhm - amount : 0n;
  const remainingCollateral = withdraw ? 0n : position.collateral;

  const validation = useMemo(() => {
    if (!account) return { label: "Connect wallet", ok: false };
    if (amount === 0n) return { label: "Enter an amount", ok: false };
    if (amount > position.debtOhm) return { label: "More than you owe", ok: false };
    if (balance !== undefined && amount > balance) return { label: "Not enough OHM", ok: false };
    return { label: withdraw ? "Repay and withdraw" : "Repay", ok: true };
  }, [account, amount, position.debtOhm, balance, withdraw]);

  // Steps are built when the dialog opens and frozen while it's open, so allowance refreshes
  // after an approval don't reshuffle them.
  // biome-ignore lint/correctness/useExhaustiveDependencies: rebuilt only on open/close
  const steps: SequenceStep[] = useMemo(() => {
    if (!account || !core || !debt || !collateralAddr || !ohm) return [];
    const list: SequenceStep[] = [
      {
        key: "approve-ohm",
        title: "Approve OHM",
        badges: [{ label: `${formatOhm(amount)} OHM` }],
        done: allowance !== undefined && allowance >= amount,
        call: () => burnerCalls.approve(ohm, core, amount),
      },
      {
        key: "repay",
        title: `Repay ${formatOhm(amount)} OHM`,
        call: () => burnerCalls.repay(debt, market.asset, amount, account),
      },
    ];
    if (withdraw) {
      list.push({
        key: "withdraw",
        title: `Withdraw ${market.symbol}`,
        badges: [
          { label: `${formatAmount(position.collateral, market.decimals)} ${market.symbol}` },
        ],
        call: () =>
          burnerCalls.withdraw(collateralAddr, market.asset, position.collateral, account),
      });
    }
    return list;
  }, [open]);
  const sequence = useTxSequence(steps);

  // Frozen with the steps: once the repay lands the live debt is 0, which would flip isFull.
  // biome-ignore lint/correctness/useExhaustiveDependencies: rebuilt only on open/close
  const success = useMemo(
    () => ({
      title: isFull ? "Loan repaid" : "Repayment confirmed",
      description: isFull
        ? withdraw
          ? `Your ${market.symbol} is back in your wallet.`
          : "This loan is closed. Your collateral stays deposited until you withdraw it."
        : `You now owe ${formatOhm(remainingDebt)} OHM.`,
    }),
    [open],
  );

  const close = () => {
    if (sequence.isComplete) {
      setInput("");
      sequence.reset();
    }
    setOpen(false);
  };

  const health = market.prices
    ? healthFactor(remainingCollateral, remainingDebt, market.prices, market.risk)
    : undefined;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div data-slot="burner-repay-form" className="flex flex-col gap-4">
        <TokenBigInput
          label="Repay"
          token={ohmToken(balance, market)}
          value={input}
          onChange={setInput}
          onMax={() => {
            const max =
              balance !== undefined && balance < position.debtOhm ? balance : position.debtOhm;
            setInput(toInputValue(max, 9));
          }}
        />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((pct) => (
            <Button
              key={pct}
              size="xs"
              variant="secondary"
              onClick={() =>
                setInput(
                  pct === 100
                    ? toInputValue(position.debtOhm, 9)
                    : toRoundedInputValue((position.debtOhm * BigInt(pct)) / 100n, 9),
                )
              }
            >
              {pct === 100 ? "Full" : `${pct}%`}
            </Button>
          ))}
          <span className="ml-auto text-xs text-secondary-t">
            You owe {formatOhm(position.debtOhm)} OHM
          </span>
        </div>
        {isFull && position.collateral > 0n && (
          <div className="flex items-center gap-3 rounded-2xl border border-a3-b bg-surface-a3 p-3 text-sm">
            <Checkbox
              id={withdrawId}
              checked={withdrawAll}
              onCheckedChange={(c) => setWithdrawAll(c === true)}
            />
            <label htmlFor={withdrawId} className="cursor-pointer">
              Withdraw all {formatAmount(position.collateral, market.decimals)} {market.symbol} too
            </label>
          </div>
        )}
        <p className="text-xs/5 text-secondary-t">
          Repaying doesn't change your due date. Fees aren't refunded on early repayment.
        </p>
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
        collateral={remainingCollateral}
        debtOhm={remainingDebt}
        maturity={position.maturity}
        now={now}
        fee={0n}
        emptyState={{
          title: "Loan closed",
          body: `Your ${formatAmount(position.collateral, market.decimals)} ${market.symbol} goes back to your wallet.`,
        }}
      />

      <div className="lg:col-span-2">
        <PriceRiskChart
          market={market}
          collateral={remainingCollateral}
          debtOhm={remainingDebt}
          before={{ collateral: position.collateral, debtOhm: position.debtOhm }}
        />
      </div>

      <BurnerTxDialog
        open={open}
        onClose={close}
        title={withdraw ? "Repay and withdraw" : "Repay"}
        rows={[
          { label: "Repay", value: `${formatOhm(amount)} OHM`, emphasis: true },
          { label: "Debt after", value: `${formatOhm(remainingDebt)} OHM` },
          ...(withdraw
            ? [
                {
                  label: "Withdraw",
                  value: `${formatAmount(position.collateral, market.decimals)} ${market.symbol}`,
                },
              ]
            : [{ label: "Health factor after", value: formatHealth(health) }]),
        ]}
        sequence={sequence}
        success={success}
      />
    </div>
  );
}

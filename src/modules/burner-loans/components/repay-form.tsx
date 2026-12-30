import { useId, useMemo, useState } from "react";
import { useLockPanelWhile } from "./panel-lock";
import { useAccount, useReadContract } from "wagmi";
import { erc20Abi } from "viem";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TokenBigInput } from "@/components/ui/token-big-input";
import { useTokenAllowance } from "@/lib/hooks/useTokenAllowance";
import { useTokenBalance } from "@/lib/hooks/useTokenBalance";
import { useBurnerLoansContracts } from "@/lib/hooks/burner-loans/useBurnerLoansContracts";
import type { BurnerPosition } from "@/lib/hooks/burner-loans/useBurnerLoansPositions";
import { useTxSequence, type SequenceStep } from "@/lib/hooks/burner-loans/useTxSequence";
import { burnerCalls } from "@/lib/hooks/burner-loans/burner-calls";
import { healthFactor, maxIn } from "@/lib/hooks/burner-loans/burner-math";
import { encodePath } from "@/lib/hooks/burner-loans/composites-encode";
import {
  closeWithCollateral,
  flashCapacityExceeded,
  repayWithUsde,
  type CompositeAction,
} from "@/lib/hooks/burner-loans/composites-flows";
import { useCompositeSteps } from "@/lib/hooks/burner-loans/useCompositeSteps";
import { useSwapQuote } from "@/lib/hooks/burner-loans/useSwapQuote";
import { cn } from "@/lib/utils";
import { getTokenAddress, TokenName } from "@/lib/tokens";
import { useFrozenWhile } from "@/lib/hooks/burner-loans/useFrozenWhile";
import { BurnerTxDialog } from "./burner-tx-dialog";
import { ProjectedPosition } from "./projected-position";
import { PriceRiskChart } from "./price-risk-chart";
import { ohmToken } from "./tokens";
import { QuoteRow, SlippageChoice } from "./use-borrowed-ohm";
import {
  formatAmount,
  formatHealth,
  formatOhm,
  parseAmount,
  toInputValue,
  toRoundedInputValue,
} from "../utils/format";

const PRESETS = [25, 50, 100] as const;

type PayWith = "ohm" | "usde" | "collateral";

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
  const {
    core,
    collateral: collateralAddr,
    debt,
    composites,
    compositesConfig,
    hasComposites,
  } = useBurnerLoansContracts();
  const [payWithChoice, setPayWith] = useState<PayWith>("ohm");
  const payWith: PayWith = hasComposites ? payWithChoice : "ohm";
  const [slippageBps, setSlippageBps] = useState(50);
  const ohm = getTokenAddress(TokenName.OHM, chainId);
  const { balance } = useTokenBalance(ohm, account);
  const { allowance } = useTokenAllowance(ohm!, account, core);

  const [input, setInput] = useState("");
  const [withdrawAll, setWithdrawAll] = useState(true);
  const [open, setOpen] = useState(false);
  useLockPanelWhile(open);
  const withdrawId = useId();

  const amount = payWith === "collateral" ? position.debtOhm : parseAmount(input, 9);
  const isFull = amount > 0n && amount === position.debtOhm;
  const withdraw = isFull && withdrawAll && position.collateral > 0n;
  const remainingDebt = amount <= position.debtOhm ? position.debtOhm - amount : 0n;
  const dai = compositesConfig?.dai;
  const fee3 = compositesConfig?.poolFee ?? 3000;
  const { balance: assetBalance } = useTokenBalance(market.asset, account);

  // USDe: buy exactly the OHM owed. Collateral: flash DAI for the OHM, then buy the DAI back.
  const usdeCost = useSwapQuote({
    path: ohm ? encodePath([ohm, market.asset], fee3) : undefined,
    amount,
    exact: "out",
    enabled: payWith === "usde",
  });
  const usdeMaxIn = usdeCost.quote !== undefined ? maxIn(usdeCost.quote, slippageBps) : undefined;
  const daiCost = useSwapQuote({
    path: ohm && dai ? encodePath([ohm, market.asset, dai], fee3) : undefined,
    amount: position.debtOhm,
    exact: "out",
    enabled: payWith === "collateral",
  });
  const flashDai = daiCost.quote !== undefined ? maxIn(daiCost.quote, slippageBps) : 0n;
  const buyBack = useSwapQuote({
    path: dai ? encodePath([dai, market.asset], fee3) : undefined,
    amount: flashDai,
    exact: "out",
    enabled: payWith === "collateral",
  });
  const usdeBack =
    buyBack.quote !== undefined && position.collateral > buyBack.quote
      ? position.collateral - buyBack.quote
      : buyBack.quote !== undefined
        ? 0n
        : undefined;
  // The buy-back may spend at most its quote plus slippage; the rest is what's guaranteed back.
  const buyBackMaxIn = buyBack.quote !== undefined ? maxIn(buyBack.quote, slippageBps) : undefined;
  const usdeMinBack =
    buyBackMaxIn !== undefined
      ? position.collateral > buyBackMaxIn
        ? position.collateral - buyBackMaxIn
        : 0n
      : undefined;
  const { data: lenderDai } = useReadContract({
    address: dai,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: compositesConfig ? [compositesConfig.flashLender] : undefined,
    query: { enabled: payWith === "collateral" && !!compositesConfig },
  });

  const closing = payWith === "collateral";
  const remainingCollateral = withdraw || closing ? 0n : position.collateral;

  const compositeAction: CompositeAction | undefined = useMemo(() => {
    if (payWith === "ohm" || !account || !composites || !ohm || !dai) return undefined;
    const ctx = {
      account,
      composites,
      asset: market.asset,
      ohm,
      dai,
      poolFee: fee3,
      maxMaturity: position.maturity,
    };
    if (payWith === "usde")
      return usdeMaxIn !== undefined
        ? repayWithUsde(ctx, {
            repay: amount,
            usdeMaxIn,
            withdrawCredit: withdraw ? position.collateral : undefined,
          })
        : undefined;
    return buyBackMaxIn !== undefined
      ? closeWithCollateral(ctx, {
          debtOhm: position.debtOhm,
          collateralCredit: position.collateral,
          flashDai,
          buyBackMaxIn,
        })
      : undefined;
  }, [
    payWith,
    account,
    composites,
    ohm,
    dai,
    market.asset,
    fee3,
    position,
    usdeMaxIn,
    amount,
    withdraw,
    buyBackMaxIn,
    flashDai,
  ]);
  const composite = useCompositeSteps({
    action: compositeAction,
    asset: market.asset,
    symbol: market.symbol,
    open: open && payWith !== "ohm",
    now,
    title: closing
      ? "Close loan with collateral"
      : `Repay ${formatOhm(amount)} OHM with ${market.symbol}`,
  });

  const validation = useMemo(() => {
    if (!account) return { label: "Connect wallet", ok: false };
    if (amount === 0n) return { label: "Enter an amount", ok: false };
    if (amount > position.debtOhm) return { label: "More than you owe", ok: false };
    if (payWith === "ohm" && balance !== undefined && amount > balance)
      return { label: "Not enough OHM", ok: false };
    if (payWith === "usde") {
      if (usdeMaxIn === undefined)
        return { label: usdeCost.isLoading ? "Getting a quote…" : "No swap route", ok: false };
      if (assetBalance !== undefined && usdeMaxIn > assetBalance)
        return { label: `Not enough ${market.symbol}`, ok: false };
    }
    if (closing) {
      if (usdeMinBack === undefined)
        return {
          label: daiCost.isLoading || buyBack.isLoading ? "Getting a quote…" : "No swap route",
          ok: false,
        };
      if (usdeBack === 0n) return { label: "Collateral doesn't cover the debt", ok: false };
      if (lenderDai !== undefined && flashCapacityExceeded(flashDai, lenderDai))
        return { label: "Flash liquidity is limited on this network", ok: false };
    }
    if (payWith !== "ohm" && !composite.ready) return { label: "Checking wallet…", ok: false };
    if (closing) return { label: "Close loan", ok: true };
    return { label: withdraw ? "Repay and withdraw" : "Repay", ok: true };
  }, [
    account,
    amount,
    position.debtOhm,
    balance,
    withdraw,
    payWith,
    usdeMaxIn,
    usdeCost.isLoading,
    assetBalance,
    market.symbol,
    closing,
    usdeMinBack,
    usdeBack,
    daiCost.isLoading,
    buyBack.isLoading,
    lenderDai,
    flashDai,
    composite.ready,
  ]);

  // Steps are built when the dialog opens and frozen while it's open, so allowance refreshes
  // after an approval don't reshuffle them.
  // biome-ignore lint/correctness/useExhaustiveDependencies: rebuilt only on open/close
  const legacySteps: SequenceStep[] = useMemo(() => {
    if (payWith !== "ohm" || !account || !core || !debt || !collateralAddr || !ohm) return [];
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
  const steps = payWith === "ohm" ? legacySteps : composite.steps;
  const sequence = useTxSequence(steps, { safe: composite.isSafe, ready: !!composite.route });

  // Frozen with the steps: once the repay lands the live debt is 0, which would flip isFull.
  // biome-ignore lint/correctness/useExhaustiveDependencies: rebuilt only on open/close
  const success = useMemo(
    () => ({
      title: closing ? "Loan closed" : isFull ? "Loan repaid" : "Repayment confirmed",
      description: closing
        ? `What was left of your ${market.symbol} is back in your wallet.`
        : isFull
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

  // The dialog shows the bounds in the batch it froze on open, not live quotes.
  const reviewRows = useFrozenWhile(
    [
      { label: "Repay", value: `${formatOhm(amount)} OHM`, emphasis: true },
      ...(payWith === "usde" && usdeMaxIn !== undefined
        ? [
            {
              label: "Pay at most",
              value: `${formatAmount(usdeMaxIn, market.decimals)} ${market.symbol}`,
            },
          ]
        : []),
      ...(closing
        ? [
            {
              label: "Flash loan",
              value: `${formatAmount(flashDai, 18)} DAI, repaid in the same transaction`,
            },
            {
              label: "You get back at least",
              value:
                usdeMinBack !== undefined
                  ? `${formatAmount(usdeMinBack, market.decimals)} ${market.symbol}`
                  : "—",
            },
          ]
        : []),
      { label: "Debt after", value: `${formatOhm(remainingDebt)} OHM` },
      ...(withdraw && !closing
        ? [
            {
              label: "Withdraw",
              value: `${formatAmount(position.collateral, market.decimals)} ${market.symbol}`,
            },
          ]
        : [{ label: "Health factor after", value: formatHealth(health) }]),
    ],
    open,
  );

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div data-slot="burner-repay-form" className="flex flex-col gap-4">
        {hasComposites && (
          <div className="flex flex-col gap-2">
            <span className="text-xs font-medium text-secondary-t">Pay with</span>
            <div className="grid grid-cols-3 gap-1 rounded-full bg-surface-a3 p-1">
              {(
                [
                  ["ohm", "OHM"],
                  ["usde", market.symbol],
                  ["collateral", "Collateral"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={payWith === value}
                  onClick={() => setPayWith(value)}
                  className={cn(
                    "h-9 rounded-full text-sm font-medium transition-colors",
                    payWith === value
                      ? "bg-primary-t text-surface-bg-l1"
                      : "text-secondary-t hover:text-primary-t",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
        {closing ? (
          <div className="flex flex-col gap-2 rounded-2xl bg-surface-a3 p-4">
            <QuoteRow label="Repays">{formatOhm(position.debtOhm)} OHM, the whole loan</QuoteRow>
            <QuoteRow label="Uses your collateral">
              {formatAmount(position.collateral, market.decimals)} {market.symbol}
            </QuoteRow>
            <QuoteRow label="You get back">
              <span className="text-lg font-semibold">
                {usdeBack !== undefined
                  ? `≈ ${formatAmount(usdeBack, market.decimals)} ${market.symbol}`
                  : "—"}
              </span>
            </QuoteRow>
            <QuoteRow label={`At least (${slippageBps / 100}% slippage)`}>
              {usdeMinBack !== undefined
                ? `${formatAmount(usdeMinBack, market.decimals)} ${market.symbol}`
                : "—"}
            </QuoteRow>
            <SlippageChoice value={slippageBps} onChange={setSlippageBps} />
            <p className="text-xs/5 text-secondary-t">
              One transaction: a flash loan buys the OHM, repays the loan, withdraws your collateral
              and sells just enough of it to pay the flash loan back. Nothing is needed in your
              wallet.
            </p>
          </div>
        ) : (
          <>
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
          </>
        )}
        {payWith === "usde" && amount > 0n && (
          <div className="flex flex-col gap-2 rounded-2xl bg-surface-a3 p-4">
            <QuoteRow label="Costs">
              <span className="text-lg font-semibold">
                {usdeCost.quote !== undefined
                  ? `≈ ${formatAmount(usdeCost.quote, market.decimals)} ${market.symbol}`
                  : "—"}
              </span>
            </QuoteRow>
            <QuoteRow label={`At most (${slippageBps / 100}% slippage)`}>
              {usdeMaxIn !== undefined
                ? `${formatAmount(usdeMaxIn, market.decimals)} ${market.symbol}`
                : "—"}
            </QuoteRow>
            <QuoteRow label="Route">{market.symbol} → OHM · Uniswap, 0.3% pool</QuoteRow>
            <SlippageChoice value={slippageBps} onChange={setSlippageBps} />
          </div>
        )}
        {isFull && !closing && position.collateral > 0n && (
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
          body: closing
            ? `About ${usdeBack !== undefined ? formatAmount(usdeBack, market.decimals) : "—"} ${market.symbol} goes back to your wallet.`
            : `Your ${formatAmount(position.collateral, market.decimals)} ${market.symbol} goes back to your wallet.`,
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
        title={closing ? "Close loan with collateral" : withdraw ? "Repay and withdraw" : "Repay"}
        notice={
          payWith === "ohm"
            ? undefined
            : `Swaps revert if the price moves more than ${slippageBps / 100}%.`
        }
        rows={reviewRows}
        sequence={sequence}
        success={success}
      />
    </div>
  );
}

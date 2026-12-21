import { useMemo, useState } from "react";
import { useLockPanelWhile } from "./panel-lock";
import { useAccount, useConfig, useReadContract } from "wagmi";
import { erc20Abi, zeroAddress } from "viem";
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
  borrowForExposure,
  compositeFeeBudget,
  feeBudgetUpperBound,
  maxLeverageBorrow,
  minOut,
} from "@/lib/hooks/burner-loans/burner-math";
import { encodePath } from "@/lib/hooks/burner-loans/composites-encode";
import {
  borrowSwap,
  depositBorrow,
  flashCapacityExceeded,
  leverage,
  type CompositeAction,
  type FlowContext,
} from "@/lib/hooks/burner-loans/composites-flows";
import { useCompositeSteps } from "@/lib/hooks/burner-loans/useCompositeSteps";
import { useSwapQuote } from "@/lib/hooks/burner-loans/useSwapQuote";
import { getTokenAddress, TokenName } from "@/lib/tokens";
import { cn } from "@/lib/utils";
import { QuoteRow, SlippageChoice, UseBorrowedOhm, type BorrowUse } from "./use-borrowed-ohm";
import { useFrozenWhile } from "@/lib/hooks/burner-loans/useFrozenWhile";
import { useWalletRoute } from "@/lib/hooks/burner-loans/useWalletRoute";
import { signingWindowSeconds } from "@/lib/hooks/burner-loans/wallet-steps";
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
/** Leverage presets pick exposure (collateral ÷ equity), in bps: 1.5×, 2×, 3×, 4×. */
const EXPOSURES = [15_000, 20_000, 30_000, 40_000] as const;
const ONE_OHM = 10n ** 9n;
/** Two extra 0.3% pool fees on the leverage path beyond the one in the spot quote. */
const EXTRA_HOP_FEES_BPS = 60n;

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
  const {
    chainId,
    core,
    collateral: collateralAddr,
    debt,
    composites,
    compositesConfig,
    hasComposites,
  } = useBurnerLoansContracts();
  const ohm = getTokenAddress(TokenName.OHM, chainId);
  const [use, setUse] = useState<BorrowUse>("keep");
  const [slippageBps, setSlippageBps] = useState(50);
  const mode: BorrowUse = hasComposites ? use : "keep";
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
  const walletKind = useWalletRoute(chainId);
  const add = parseAmount(collateralInput, market.decimals);
  const borrowAmount = parseAmount(borrowInput, 9);
  const prices = market.prices;
  const dai = compositesConfig?.dai;
  const fee3 = compositesConfig?.poolFee ?? 3000;

  // Quotes. Swap: OHM → USDe for the borrow. Leverage: OHM → USDe → DAI sizes the flash loan,
  // then DAI → USDe is what gets deposited. The spot quote prices presets and the limit.
  const swapQuote = useSwapQuote({
    path: ohm ? encodePath([ohm, market.asset], fee3) : undefined,
    amount: borrowAmount,
    exact: "in",
    enabled: mode === "swap",
  });
  const spotQuote = useSwapQuote({
    path: ohm ? encodePath([ohm, market.asset], fee3) : undefined,
    amount: ONE_OHM,
    exact: "in",
    enabled: mode === "leverage",
  });
  const daiQuote = useSwapQuote({
    path: ohm && dai ? encodePath([ohm, market.asset, dai], fee3) : undefined,
    amount: borrowAmount,
    exact: "in",
    enabled: mode === "leverage",
  });
  const flashDai = daiQuote.quote !== undefined ? minOut(daiQuote.quote, slippageBps) : 0n;
  const usdeQuote = useSwapQuote({
    path: dai ? encodePath([dai, market.asset], fee3) : undefined,
    amount: flashDai,
    exact: "in",
    enabled: mode === "leverage",
  });
  const daiToUsdeMinOut =
    usdeQuote.quote !== undefined ? minOut(usdeQuote.quote, slippageBps) : undefined;
  const usdeOut = swapQuote.quote !== undefined ? minOut(swapQuote.quote, slippageBps) : undefined;
  const { data: lenderDai } = useReadContract({
    address: dai,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: compositesConfig ? [compositesConfig.flashLender] : undefined,
    query: { enabled: mode === "leverage" && !!compositesConfig },
  });

  /** Collateral units each borrowed OHM adds when sold into collateral (after fees, slippage). */
  const leverageRate = useMemo(() => {
    if (borrowAmount > 0n && daiToUsdeMinOut !== undefined)
      return (daiToUsdeMinOut * ONE_OHM) / borrowAmount;
    if (spotQuote.quote === undefined) return undefined;
    return minOut((spotQuote.quote * (10_000n - EXTRA_HOP_FEES_BPS)) / 10_000n, slippageBps);
  }, [borrowAmount, daiToUsdeMinOut, spotQuote.quote, slippageBps]);

  const leverageAdded =
    mode === "leverage"
      ? (daiToUsdeMinOut ??
        (leverageRate !== undefined ? (borrowAmount * leverageRate) / ONE_OHM : 0n))
      : 0n;
  const baseCollateral = existingCollateral + add;
  const projectedCollateral = baseCollateral + leverageAdded;
  const projectedDebt = existingDebt + borrowAmount;

  const limit = useMemo(() => {
    if (!prices) return 0n;
    let byHealth: bigint;
    if (mode === "leverage") {
      if (leverageRate === undefined) return 0n;
      byHealth = maxLeverageBorrow({
        collateral: baseCollateral,
        debtOhm: existingDebt,
        ohmToCollateral: leverageRate,
        slippageBps: 0,
        prices,
        risk: market.risk,
      });
    } else {
      const total = maxPrincipalForCollateral(projectedCollateral, prices, market.risk);
      byHealth = total > existingDebt ? total - existingDebt : 0n;
    }
    return byHealth < roomOhm ? byHealth : roomOhm;
  }, [
    prices,
    mode,
    leverageRate,
    baseCollateral,
    projectedCollateral,
    market.risk,
    existingDebt,
    roomOhm,
  ]);

  // Exposure = collateral ÷ equity, where equity is collateral less what the debt is worth.
  const equity = useMemo(() => {
    if (leverageRate === undefined) return 0n;
    const debtValue = (existingDebt * leverageRate) / ONE_OHM;
    return baseCollateral > debtValue ? baseCollateral - debtValue : 0n;
  }, [baseCollateral, existingDebt, leverageRate]);
  const exposurePresets = useMemo(() => {
    if (mode !== "leverage" || leverageRate === undefined || !prices || equity === 0n) return [];
    return EXPOSURES.map((bps) => {
      const target =
        borrowForExposure(equity, bps, leverageRate) + (equity * ONE_OHM) / leverageRate;
      const fromCollateral = (baseCollateral * ONE_OHM) / leverageRate;
      const borrow = target > fromCollateral ? target - fromCollateral : 0n;
      const collateralAfter = baseCollateral + (borrow * leverageRate) / ONE_OHM;
      return {
        bps,
        borrow,
        health: healthFactor(collateralAfter, existingDebt + borrow, prices, market.risk),
      };
    });
  }, [mode, leverageRate, prices, equity, baseCollateral, existingDebt, market.risk]);
  const exposure =
    mode === "leverage" && equity > 0n
      ? Number((projectedCollateral * 100n) / equity) / 100
      : undefined;
  const maxExposure =
    mode === "leverage" && equity > 0n && leverageRate !== undefined
      ? Number(((baseCollateral + (limit * leverageRate) / ONE_OHM) * 10n) / equity) / 10
      : undefined;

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

  // Deposit + borrow, and anything that swaps, runs as one Composites batch.
  const usesComposites = hasComposites && (mode !== "keep" || (add > 0n && borrowAmount > 0n));
  const compositeAction: CompositeAction | undefined = useMemo(() => {
    if (!usesComposites || !account || !composites || !ohm || !dai || !maturity) return undefined;
    const ctx: FlowContext = {
      account,
      composites,
      asset: market.asset,
      ohm,
      dai,
      poolFee: fee3,
      // A new loan's maturity is set when the batch lands; allow for the wallet's signing time.
      maxMaturity: isNewLoan ? maturity + signingWindowSeconds(walletKind.isSafe) : maturity,
    };
    const feeBudget = compositeFeeBudget({
      feeFree,
      previewFee: fee,
      upperBound:
        prices && market.feeConfig
          ? feeBudgetUpperBound(borrowAmount, prices, market.risk, market.feeConfig)
          : undefined,
    });
    const inputs = {
      deposit: add,
      borrow: borrowAmount,
      feeBudget,
      existing: { collateral: existingCollateral, debtOhm: existingDebt },
    };
    if (mode === "swap")
      return usdeOut !== undefined
        ? borrowSwap(ctx, { ...inputs, usdeMinOut: usdeOut })
        : undefined;
    if (mode === "leverage")
      return daiToUsdeMinOut !== undefined
        ? leverage(ctx, { ...inputs, flashDai, daiToUsdeMinOut })
        : undefined;
    return depositBorrow(ctx, inputs);
  }, [
    usesComposites,
    account,
    composites,
    ohm,
    dai,
    maturity,
    market,
    fee3,
    isNewLoan,
    walletKind.isSafe,
    feeFree,
    fee,
    prices,
    add,
    borrowAmount,
    existingCollateral,
    existingDebt,
    mode,
    usdeOut,
    daiToUsdeMinOut,
    flashDai,
  ]);
  const composite = useCompositeSteps({
    action: compositeAction,
    asset: market.asset,
    symbol: market.symbol,
    open: open && usesComposites,
    now,
    title:
      mode === "swap"
        ? "Borrow and swap to USDe"
        : mode === "leverage"
          ? "Open leveraged loan"
          : `Deposit and borrow ${formatOhm(borrowAmount)} OHM`,
  });
  const walletReady = composite.ready;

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
    if (mode !== "keep" && borrowAmount === 0n)
      return { label: "Enter an amount to borrow", ok: false };
    if (mode === "swap" && usdeOut === undefined)
      return { label: swapQuote.isLoading ? "Getting a quote…" : "No swap route", ok: false };
    if (mode === "leverage") {
      if (daiToUsdeMinOut === undefined)
        return {
          label: daiQuote.isLoading || usdeQuote.isLoading ? "Getting a quote…" : "No swap route",
          ok: false,
        };
      if (lenderDai !== undefined && flashCapacityExceeded(flashDai, lenderDai))
        return { label: "Flash liquidity is limited on this network", ok: false };
    }
    if (usesComposites && !walletReady) return { label: "Checking wallet…", ok: false };
    return { label: isNewLoan ? "Review loan" : "Review", ok: true };
  }, [
    account,
    market,
    prices,
    add,
    borrowAmount,
    balance,
    projectedCollateral,
    limit,
    isNewLoan,
    mode,
    usdeOut,
    swapQuote.isLoading,
    daiToUsdeMinOut,
    daiQuote.isLoading,
    usdeQuote.isLoading,
    lenderDai,
    flashDai,
    usesComposites,
    walletReady,
  ]);

  // Steps are built when the dialog opens and frozen while it's open, so allowance refreshes
  // after an approval don't reshuffle them.
  // biome-ignore lint/correctness/useExhaustiveDependencies: rebuilt only on open/close
  const legacySteps: SequenceStep[] = useMemo(() => {
    if (usesComposites || !account || !core || !collateralAddr || !debt) return [];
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

  const steps = usesComposites ? composite.steps : legacySteps;
  const sequence = useTxSequence(steps, { safe: composite.isSafe, ready: !!composite.route });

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

  // The dialog shows the bounds in the batch it froze on open, not live quotes.
  const review = useFrozenWhile(
    {
      headline:
        maturity && borrowAmount > 0n
          ? {
              label: "Due date",
              value: formatDateTimeUtc(maturity),
              sub: isNewLoan
                ? `${termDays(market.config.termLength)}-day term. Extend before then to keep the loan.`
                : "Unchanged",
            }
          : undefined,
      rows: [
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
        ...(mode === "swap" && usdeOut !== undefined
          ? [
              {
                label: "You receive at least",
                value: `${formatAmount(usdeOut, market.decimals)} ${market.symbol}`,
              },
            ]
          : []),
        ...(mode === "leverage"
          ? [
              {
                label: "Flash loan",
                value: `${formatAmount(flashDai, 18)} DAI, repaid in the same transaction`,
              },
              {
                label: "Collateral after",
                value: `${formatAmount(projectedCollateral, market.decimals)} ${market.symbol}`,
              },
            ]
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
      ],
    },
    open,
  );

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
          balanceLabel={
            mode === "leverage" && maxExposure !== undefined && limit > 0n
              ? `Up to ${maxExposure.toFixed(1)}× · health 1.00 at the max ·`
              : "Limit"
          }
          token={ohmToken(limit, market)}
          value={borrowInput}
          onChange={setBorrowInput}
          onMax={() => setBorrowInput(toInputValue(limit, 9))}
        />
        {mode === "leverage" ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-secondary-t">Exposure</span>
            <div className="flex flex-wrap items-center gap-2">
              {exposurePresets.length > 0
                ? exposurePresets.map((p) => (
                    <Button
                      key={p.bps}
                      size="xs"
                      variant="secondary"
                      disabled={p.borrow === 0n || p.borrow > limit}
                      aria-pressed={p.borrow > 0n && p.borrow === borrowAmount}
                      onClick={() => setBorrowInput(toRoundedInputValue(p.borrow, 9))}
                    >
                      {`${p.bps / 10_000}× · health ${formatHealth(p.health)}`}
                    </Button>
                  ))
                : // Keep the choices visible while they can't be priced yet.
                  EXPOSURES.map((bps) => (
                    <Button key={bps} size="xs" variant="secondary" disabled>
                      {`${bps / 10_000}×`}
                    </Button>
                  ))}
            </div>
            <span className="text-xs text-secondary-t">
              {!prices || leverageRate === undefined
                ? "Exposure options need OHM's price, which is unavailable right now."
                : equity === 0n
                  ? "Enter a deposit to see the health at each exposure."
                  : "Presets pick exposure, not a share of the limit: health drops fast near the maximum."}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((pct) => (
              <Button
                key={pct}
                size="xs"
                variant="secondary"
                disabled={limit === 0n}
                onClick={() => setBorrowInput(toRoundedInputValue((limit * BigInt(pct)) / 100n, 9))}
              >
                {`${pct}%`}
              </Button>
            ))}
            {borrowAmount > 0n && limit > 0n && (
              <span className={cn("ml-auto text-xs", over > 0n ? "text-red" : "text-secondary-t")}>
                {usedPct.toFixed(0)}% of your limit
              </span>
            )}
          </div>
        )}
        {hasComposites && <UseBorrowedOhm value={use} onChange={setUse} symbol={market.symbol} />}
        {mode === "swap" && (
          <div className="flex flex-col gap-2 rounded-2xl bg-surface-a3 p-4">
            <QuoteRow label="You receive">
              <span className="text-lg font-semibold">
                {swapQuote.quote !== undefined
                  ? `≈ ${formatAmount(swapQuote.quote, market.decimals)} ${market.symbol}`
                  : "—"}
              </span>
            </QuoteRow>
            <QuoteRow label={`At least (${slippageBps / 100}% slippage)`}>
              {usdeOut !== undefined
                ? `${formatAmount(usdeOut, market.decimals)} ${market.symbol}`
                : "—"}
            </QuoteRow>
            <QuoteRow label="Route">OHM → {market.symbol} · Uniswap, 0.3% pool</QuoteRow>
            <SlippageChoice value={slippageBps} onChange={setSlippageBps} />
          </div>
        )}
        {mode === "swap" && borrowAmount > 0n && (
          <p className="rounded-xl bg-yellow/10 px-3.5 py-3 text-sm/5 text-primary-t">
            You still owe <strong>{formatOhm(borrowAmount)} OHM</strong>. If OHM rises before you
            repay, repaying costs more {market.symbol} than you received.
          </p>
        )}
        {mode === "leverage" && (
          <div className="flex flex-col gap-2 rounded-2xl bg-surface-a3 p-4">
            <QuoteRow label="Added to your collateral">
              <span className="text-lg font-semibold">
                {leverageAdded > 0n
                  ? `≈ ${formatAmount(leverageAdded, market.decimals)} ${market.symbol}`
                  : "—"}
              </span>
            </QuoteRow>
            <QuoteRow label="Exposure">
              {exposure !== undefined ? `${exposure.toFixed(2)}× your equity` : "—"}
            </QuoteRow>
            <QuoteRow label="How">
              Flash loan, OHM → {market.symbol}, all in one transaction
            </QuoteRow>
            <SlippageChoice value={slippageBps} onChange={setSlippageBps} />
          </div>
        )}
        {mode === "leverage" && borrowAmount > 0n && (
          <p className="rounded-xl bg-yellow/10 px-3.5 py-3 text-sm/5 text-primary-t">
            <strong>A bet that OHM falls or stays flat.</strong> You owe {formatOhm(projectedDebt)}{" "}
            OHM but hold only {market.symbol}. If OHM rises, repaying costs more. If it falls, it
            costs less.
          </p>
        )}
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
        headline={review.headline}
        rows={review.rows}
        notice={
          mode === "keep"
            ? "Fees aren't refunded if you repay early."
            : `Fees aren't refunded if you repay early. Swaps revert if the price moves more than ${slippageBps / 100}%.`
        }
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
          title:
            borrowAmount > 0n
              ? mode === "leverage"
                ? "Leveraged loan opened"
                : "Loan opened"
              : "Collateral added",
          description:
            borrowAmount > 0n && maturity
              ? `${
                  mode === "swap"
                    ? `The ${market.symbol} is in your wallet.`
                    : mode === "leverage"
                      ? "The sold OHM is in your collateral."
                      : `${formatOhm(borrowAmount)} OHM is in your wallet.`
                } Repay or extend by ${formatDateTimeUtc(maturity)}.`
              : "Your collateral is deposited.",
        }}
      />
    </div>
  );
}

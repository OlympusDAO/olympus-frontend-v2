import { useId, useMemo, useState } from "react";
import { useLockPanelWhile } from "./panel-lock";
import { useAccount, useConfig, useReadContract } from "wagmi";
import { zeroAddress } from "viem";
import BurnerLoansDebtAbi from "@/abis/BurnerLoansDebt";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useTokenAllowance } from "@/lib/hooks/useTokenAllowance";
import { useBurnerLoansContracts } from "@/lib/hooks/burner-loans/useBurnerLoansContracts";
import type { BurnerPosition } from "@/lib/hooks/burner-loans/useBurnerLoansPositions";
import { useWalletRoute } from "@/lib/hooks/burner-loans/useWalletRoute";
import { useTxSequence, type SequenceStep } from "@/lib/hooks/burner-loans/useTxSequence";
import { burnerCalls, isFeeFree, quoteExtendFee } from "@/lib/hooks/burner-loans/burner-calls";
import { extensionOptions, withFeeBuffer } from "@/lib/hooks/burner-loans/burner-math";
import { cn } from "@/lib/utils";
import { BurnerTxDialog } from "./burner-tx-dialog";
import { ProjectedPosition } from "./projected-position";
import { PriceRiskChart } from "./price-risk-chart";
import {
  formatAmount,
  formatDate,
  formatDateTimeUtc,
  formatHealth,
  formatOhm,
  termDays,
} from "../utils/format";

const MAX_UINT = 2n ** 256n - 1n;

/**
 * Extensions add whole terms to the stored due date. FLOAN rejects a new due date later
 * than now + maxMaturityHorizon, so options past that are shown disabled with the limit.
 */
export function ExtendForm({ position, now }: { position: BurnerPosition; now: number }) {
  const { market } = position;
  const { address: account } = useAccount();
  const wagmiConfig = useConfig();
  const { chainId, core, debt } = useBurnerLoansContracts();
  const { isSafe, route } = useWalletRoute(chainId);
  const { allowance } = useTokenAllowance(market.asset, account, core);
  const { termLength, maxMaturityHorizon, originationsEnabled } = market.config;
  const days = termDays(termLength);
  const options = extensionOptions({
    maturity: position.maturity,
    now,
    termLength,
    maxMaturityHorizon,
  });
  const firstAllowed = options.find((o) => o.allowed);
  const [terms, setTerms] = useState<number | undefined>(firstAllowed?.terms);
  const [open, setOpen] = useState(false);
  useLockPanelWhile(open);
  const idPrefix = useId();
  const limit = now + maxMaturityHorizon;
  const selected = options.find((o) => o.terms === terms && o.allowed);

  const feeFree = isFeeFree(market.feeConfig);
  const { data: preview, error: previewError } = useReadContract({
    address: debt,
    abi: BurnerLoansDebtAbi,
    functionName: "previewExtend",
    args: [market.asset, account!, selected?.terms ?? 1, MAX_UINT, zeroAddress],
    query: { enabled: !!debt && !!account && !!selected },
  });
  const fee = feeFree ? 0n : preview?.fee;
  const newMaturity = preview ? Number(preview.maturity) : selected?.maturity;

  const validation = useMemo(() => {
    if (!account) return { label: "Connect wallet", ok: false };
    if (!originationsEnabled) return { label: "Extensions are paused", ok: false };
    if (now >= position.maturity) return { label: "Past due: repay instead", ok: false };
    if (!selected) return { label: "No extension fits the limit", ok: false };
    if (previewError) return { label: "Can't extend right now", ok: false };
    return { label: `Extend to ${formatDate(newMaturity ?? selected.maturity)}`, ok: true };
  }, [account, originationsEnabled, now, position.maturity, selected, previewError, newMaturity]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: rebuilt only on open/close
  const steps: SequenceStep[] = useMemo(() => {
    if (!account || !core || !debt || !selected) return [];
    const list: SequenceStep[] = [];
    if (!feeFree) {
      const need = fee !== undefined ? withFeeBuffer(fee) : undefined;
      list.push({
        key: "approve-fee",
        title: `Approve ${market.symbol} fee`,
        done: need !== undefined && allowance !== undefined && allowance >= need,
        call: async () =>
          burnerCalls.approve(
            market.asset,
            core,
            await quoteExtendFee(wagmiConfig, debt, market.asset, account, selected.terms),
          ),
      });
    }
    list.push({
      key: "extend",
      title: `Extend to ${formatDate(selected.maturity)}`,
      badges: [{ label: "Checked against the current term length just before you sign." }],
      call: async () =>
        burnerCalls.extend(
          debt,
          market.asset,
          account,
          selected.terms,
          feeFree
            ? 0n
            : await quoteExtendFee(wagmiConfig, debt, market.asset, account, selected.terms),
        ),
    });
    return list;
  }, [open]);
  // Don't send until the wallet is classified: a Safe never returns a receipt.
  const sequence = useTxSequence(steps, { safe: isSafe, ready: !!route });

  const close = () => {
    if (sequence.isComplete) sequence.reset();
    setOpen(false);
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <div data-slot="burner-extend-form" className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium text-secondary-t">
            Add to due date ({formatDate(position.maturity)})
          </span>
          <RadioGroup
            value={terms !== undefined ? String(terms) : undefined}
            onValueChange={(v) => setTerms(Number(v))}
            className="gap-2"
          >
            {options.map((o) => (
              <div
                key={o.terms}
                className={cn(
                  "flex items-center gap-3 rounded-2xl border p-4 transition-colors",
                  o.allowed ? "border-a5-b hover:bg-surface-a3" : "border-a3-b opacity-60",
                  terms === o.terms && o.allowed && "border-primary-t bg-surface-a3",
                )}
              >
                <RadioGroupItem
                  id={`${idPrefix}-${o.terms}`}
                  value={String(o.terms)}
                  disabled={!o.allowed}
                />
                <label
                  htmlFor={`${idPrefix}-${o.terms}`}
                  className={cn(
                    "flex flex-1 items-center justify-between gap-3",
                    o.allowed ? "cursor-pointer" : "cursor-not-allowed",
                  )}
                >
                  <span className="text-sm font-semibold">{o.terms * days} days</span>
                  <span className="text-sm text-secondary-t">
                    {o.allowed ? formatDate(o.maturity) : `Past the ${formatDate(limit)} limit`}
                  </span>
                </label>
              </div>
            ))}
          </RadioGroup>
        </div>
        <p className="text-xs/5 text-secondary-t">
          Extensions add whole {days}-day terms to your current due date, up to{" "}
          {termDays(maxMaturityHorizon)} days from today. The fee covers all{" "}
          {formatOhm(position.debtOhm)} OHM for each term added, paid in {market.symbol} from your
          wallet. You can extend again later.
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
        collateral={position.collateral}
        debtOhm={position.debtOhm}
        maturity={newMaturity ?? position.maturity}
        now={now}
        fee={fee}
      />

      <div className="lg:col-span-2">
        <PriceRiskChart
          market={market}
          collateral={position.collateral}
          debtOhm={position.debtOhm}
        />
      </div>

      <BurnerTxDialog
        open={open}
        onClose={close}
        title="Review extension"
        headline={
          newMaturity
            ? {
                label: "New due date",
                value: formatDateTimeUtc(newMaturity),
                sub: `Was ${formatDate(position.maturity)} · ${selected?.terms ?? 0} term${selected?.terms === 1 ? "" : "s"} of ${days} days added`,
              }
            : undefined
        }
        rows={[
          {
            label: "Loan",
            value: `${formatAmount(position.collateral, market.decimals)} ${market.symbol} · ${formatOhm(position.debtOhm)} OHM`,
          },
          { label: "Health factor", value: `${formatHealth(position.health)}, unchanged` },
          {
            label: "Fee",
            value:
              fee === undefined
                ? "Quoted before you sign"
                : `${formatAmount(fee, market.decimals)} ${market.symbol}`,
          },
        ]}
        notice="Your health doesn't change. If OHM's price rises past your liquidation price before the new due date, this loan can still be liquidated."
        sequence={sequence}
        success={{
          title: "Loan extended",
          description: newMaturity
            ? `Your new due date is ${formatDateTimeUtc(newMaturity)}.`
            : "Your due date moved.",
        }}
      />
    </div>
  );
}

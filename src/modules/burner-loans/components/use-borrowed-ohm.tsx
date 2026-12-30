import { useId, type ReactNode } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

export type BorrowUse = "keep" | "swap" | "leverage";

const OPTIONS: { value: BorrowUse; title: string; detail: string }[] = [
  { value: "keep", title: "Keep as OHM", detail: "Sent to your wallet" },
  { value: "swap", title: "Swap to USDe", detail: "Sold, USDe sent to your wallet" },
  { value: "leverage", title: "Add to collateral", detail: "Sold, USDe deposited. Leverage" },
];

/** "Use the borrowed OHM": keep it, sell it to the wallet, or sell it into collateral. */
export function UseBorrowedOhm({
  value,
  onChange,
  symbol,
}: {
  value: BorrowUse;
  onChange: (value: BorrowUse) => void;
  symbol: string;
}) {
  const id = useId();
  return (
    <fieldset data-slot="burner-use-borrowed-ohm" className="flex flex-col gap-2">
      <legend className="mb-2 text-xs font-medium text-secondary-t">Use the borrowed OHM</legend>
      <RadioGroup
        value={value}
        onValueChange={(v) => onChange(v as BorrowUse)}
        className="grid grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {OPTIONS.map((o) => (
          <label
            key={o.value}
            htmlFor={`${id}-${o.value}`}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-2xl border p-3 transition-colors",
              value === o.value
                ? "border-primary-t bg-surface-a3"
                : "border-a5-b hover:bg-surface-a3",
            )}
          >
            <RadioGroupItem id={`${id}-${o.value}`} value={o.value} className="mt-0.5" />
            <span className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-primary-t">
                {o.title.replace("USDe", symbol)}
              </span>
              <span className="text-xs/4 text-secondary-t">{o.detail.replace("USDe", symbol)}</span>
            </span>
          </label>
        ))}
      </RadioGroup>
    </fieldset>
  );
}

/** A quote panel row. */
export function QuoteRow({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className="text-secondary-t">{label}</span>
      <span className="text-right text-primary-t">{children}</span>
    </div>
  );
}

const SLIPPAGE_CHOICES = [10, 50, 100] as const;

/** Slippage picker in basis points (0.1%, 0.5%, 1%). */
export function SlippageChoice({
  value,
  onChange,
}: {
  value: number;
  onChange: (bps: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-secondary-t">Max slippage</span>
      <div className="flex gap-1">
        {SLIPPAGE_CHOICES.map((bps) => (
          <button
            key={bps}
            type="button"
            aria-pressed={value === bps}
            aria-label={`Max slippage ${bps / 100}%`}
            onClick={() => onChange(bps)}
            className={cn(
              "h-7 rounded-full px-2.5 text-xs font-medium transition-colors",
              value === bps
                ? "bg-primary-t text-surface-bg-l1"
                : "bg-surface-a5 text-primary-t hover:bg-surface-a10",
            )}
          >
            {bps / 100}%
          </button>
        ))}
      </div>
    </div>
  );
}

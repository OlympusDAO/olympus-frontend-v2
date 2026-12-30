import { RiAlarmWarningLine, RiErrorWarningLine } from "@remixicon/react";
import { Button } from "@/components/ui/button";
import type { BurnerPosition } from "@/lib/hooks/burner-loans/useBurnerLoansPositions";
import { WAD, loanStatus } from "@/lib/hooks/burner-loans/burner-math";
import { cn } from "@/lib/utils";
import { formatAmount, formatDateTimeUtc, formatDuration, formatUsd } from "../utils/format";

/**
 * The most urgent loan, pinned above the page: past due or unhealthy (can be liquidated now),
 * then due within a week. There's no grace period, so this carries the warning.
 */
export function LoanBanner({
  positions,
  now,
  onAction,
}: {
  positions: BurnerPosition[];
  now: number;
  onAction: (asset: BurnerPosition["market"]["asset"], tab: "repay" | "extend") => void;
}) {
  const ranked = positions
    .map((p) => ({
      p,
      status: loanStatus({ debtOhm: p.debtOhm, maturity: p.maturity, health: p.health, now }),
    }))
    .filter((x) => x.status === "liquidatable" || x.status === "due-soon")
    .sort((a, b) =>
      a.status === b.status ? a.p.maturity - b.p.maturity : a.status === "liquidatable" ? -1 : 1,
    );
  const top = ranked[0];
  if (!top) return null;
  const { p, status } = top;
  const { market } = p;
  const pastDue = now >= p.maturity;
  const unhealthy = p.health !== undefined && p.health < WAD;
  const urgent = status === "liquidatable";
  const amount = `${formatAmount(p.collateral, market.decimals)} ${market.symbol}`;

  let title: string;
  let body: string;
  if (pastDue) {
    title = `Your ${market.symbol} loan is past due and can be liquidated.`;
    body = `It was due ${formatDateTimeUtc(p.maturity)}. Repay now to get your ${amount} back before a keeper liquidates it.`;
  } else if (unhealthy) {
    title = `Your ${market.symbol} loan is below health 1.00 and can be liquidated.`;
    body = `OHM's price is above this loan's limit${p.liquidation && !p.liquidation.belowBackingFloor ? ` of ${formatUsd(p.liquidation.price)}` : ""}. Add collateral or repay now.`;
  } else {
    title = `Your ${market.symbol} loan is due in ${formatDuration(p.maturity - now)}.`;
    body = `Repay or extend it by ${formatDateTimeUtc(p.maturity)}, or the ${amount} can be liquidated.`;
  }

  return (
    <div
      role="alert"
      data-slot="burner-loan-banner"
      className={cn(
        "mb-6 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center",
        urgent ? "border-red/30 bg-red/10" : "border-yellow/30 bg-yellow/10",
      )}
    >
      {urgent ? (
        <RiErrorWarningLine className="size-5 shrink-0 text-red" />
      ) : (
        <RiAlarmWarningLine className="size-5 shrink-0 text-yellow" />
      )}
      <div className="flex flex-1 flex-col gap-0.5">
        <p className="text-sm font-semibold text-primary-t">{title}</p>
        <p className="text-sm text-secondary-t">{body}</p>
      </div>
      <div className="flex gap-2">
        {!pastDue && !unhealthy && (
          <Button size="sm" variant="secondary" onClick={() => onAction(market.asset, "extend")}>
            Extend
          </Button>
        )}
        <Button size="sm" onClick={() => onAction(market.asset, "repay")}>
          Repay
        </Button>
      </div>
    </div>
  );
}

import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { TooltipInfo } from "@/components/ui/tooltip";
import type { BurnerMarket } from "@/lib/hooks/burner-loans/useBurnerLoansMarkets";
import {
  WAD,
  healthFactor,
  requiredUsdPerOhm,
  liquidationOhmPrice,
} from "@/lib/hooks/burner-loans/burner-math";
import { cn } from "@/lib/utils";
import {
  formatAmount,
  formatDate,
  formatDuration,
  formatHealth,
  formatOhm,
  formatPercentChange,
  formatUsd,
} from "../utils/format";

export function healthTone(health: bigint | undefined) {
  if (health === undefined) return "text-primary-t";
  if (health < WAD) return "text-red";
  if (health < (WAD * 110n) / 100n) return "text-yellow";
  return "text-green";
}

export function healthLabel(health: bigint | undefined) {
  if (health === undefined) return "No debt";
  if (health < WAD) return "Liquidatable";
  if (health < (WAD * 110n) / 100n) return "Close to the limit";
  return "Healthy";
}

/**
 * Right-hand panel: what the position looks like after the action being entered.
 * Health and liquidation price use the same formula as BurnerLoansRisk.
 */
export function ProjectedPosition({
  market,
  collateral,
  debtOhm,
  maturity,
  now,
  fee,
  footnotes,
  emptyState,
}: {
  market: BurnerMarket;
  collateral: bigint;
  debtOhm: bigint;
  maturity?: number;
  now: number;
  /** Undefined while unknown (quoted once collateral is deposited). */
  fee?: bigint;
  footnotes?: ReactNode;
  /** Shown instead of the default "No position" copy, e.g. when an action closes the loan. */
  emptyState?: { title: string; body: string };
}) {
  const prices = market.prices;
  const hasPosition = collateral > 0n || debtOhm > 0n;
  const health = prices ? healthFactor(collateral, debtOhm, prices, market.risk) : undefined;
  const liquidation = prices
    ? liquidationOhmPrice(collateral, debtOhm, prices, market.risk)
    : undefined;
  const rule = prices ? requiredUsdPerOhm(prices, market.risk) : undefined;

  return (
    <div
      data-slot="burner-projected-position"
      className="flex h-full flex-col rounded-2xl border border-a3-b bg-surface-a3 p-4"
    >
      <h3 className="mb-3 text-sm font-semibold">Projected Position</h3>

      {!hasPosition ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
          <p className="text-sm/5 font-semibold text-secondary-t">
            {emptyState?.title ?? "No position"}
          </p>
          <p className="mt-1 text-xs/4 text-secondary-t">
            {emptyState?.body ?? `Deposit ${market.symbol} and choose how much OHM to borrow.`}
          </p>
        </div>
      ) : (
        <div className="flex flex-col">
          <Row label="Collateral">
            <span className="flex items-center gap-1.5">
              {market.icon && <Icon name={market.icon} className="size-4" />}
              {formatAmount(collateral, market.decimals)} {market.symbol}
            </span>
          </Row>
          <Row label="Debt">
            <span className="flex items-center gap-1.5">
              <Icon name="OHMTokenIcon" className="size-4" />
              {formatOhm(debtOhm)} OHM
            </span>
          </Row>
          <Row label="Due date">
            {maturity && debtOhm > 0n ? (
              <span>
                {formatDate(maturity)}
                <span className="text-secondary-t">
                  {" "}
                  · {maturity > now ? formatDuration(maturity - now) : "past due"}
                </span>
              </span>
            ) : (
              "—"
            )}
          </Row>
          <Row
            label="Health factor"
            tooltip="Collateral value divided by what the loan requires. Below 1.00 the loan can be liquidated."
          >
            <span className={cn(healthTone(health))}>
              {formatHealth(health)}
              {debtOhm > 0n && <span className="text-secondary-t"> · {healthLabel(health)}</span>}
            </span>
          </Row>
          <Row
            label="Liquidated if OHM reaches"
            tooltip="Your loan is in OHM and your collateral isn't, so the loan gets riskier as OHM's price goes up."
          >
            {liquidation && prices ? (
              liquidation.belowBackingFloor ? (
                <span className="text-red">Any price (below backing floor)</span>
              ) : (
                <span>
                  {formatUsd(liquidation.price)}{" "}
                  <span className="text-secondary-t">
                    ({formatPercentChange(prices.ohmUsdPrice, liquidation.price)})
                  </span>
                </span>
              )
            ) : (
              "—"
            )}
          </Row>
          <Row
            label="Limit set by"
            tooltip="Each OHM borrowed needs the larger of: OHM's price ÷ max LTV, or backing × the backing multiplier."
          >
            {rule ? (rule.binding === "market" ? "OHM market price" : "Backing floor") : "—"}
          </Row>
          <Row label="Fee">
            {fee === undefined ? (
              <span className="text-secondary-t">Quoted after deposit</span>
            ) : (
              `${formatAmount(fee, market.decimals)} ${market.symbol}`
            )}
          </Row>
        </div>
      )}

      {prices && rule && (
        <p className="mt-4 text-xs/5 text-secondary-t">
          Each OHM needs {formatUsd(rule.market)} of collateral at today's price (
          {market.config.maxLtvBps / 100}% LTV) and {formatUsd(rule.backing)} under the backing
          floor ({market.config.backingMultiplierBps / 100}% × {formatUsd(prices.backingPerOhmUsd)}
          ). The higher one applies.
        </p>
      )}
      {!prices && (
        <p className="mt-4 text-xs/5 text-yellow">
          Prices are unavailable right now, so health can't be calculated. Repaying still works.
        </p>
      )}
      {footnotes}
    </div>
  );
}

function Row({
  label,
  tooltip,
  children,
}: {
  label: string;
  tooltip?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-a3-b py-2 last:border-b-0">
      {tooltip ? (
        <TooltipInfo title={tooltip} className="text-xs font-normal">
          {label}
        </TooltipInfo>
      ) : (
        <span className="text-xs text-secondary-t">{label}</span>
      )}
      <div className="text-right text-sm font-medium">{children}</div>
    </div>
  );
}

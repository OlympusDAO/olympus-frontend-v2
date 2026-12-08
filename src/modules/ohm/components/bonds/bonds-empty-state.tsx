import { Card } from "@/components/ui/card";
import { formatUtc } from "@/lib/bonds/bond-math";
import { fmt, fmtDuration, fmtPct } from "@/lib/bonds/format";
import type { LastReserveMarket } from "@/lib/hooks/bonds/reserveBondIndexer";

export function lastMarketLine(last: LastReserveMarket & { quoteSymbol?: string }): string {
  const verb = last.soldOut ? "sold out" : "closed";
  const paid = last.quoteSymbol ? ` for ${fmt(last.purchasedQuote, 2)} ${last.quoteSymbol}` : "";
  const avg =
    last.avgDiscount !== undefined ? ` at an average ${fmtPct(last.avgDiscount)} discount` : "";
  return `Last market ${verb} ${formatUtc(last.closedSec)}: ${fmt(last.soldOhm, 0)} OHM${paid}${avg}, ${fmtDuration(last.durationSec).replace(/ 0m$/, "")} after it opened.`;
}

export function BondsEmptyState({
  last,
  isConnected,
}: {
  last?: LastReserveMarket & { quoteSymbol?: string };
  isConnected: boolean;
}) {
  return (
    <Card data-slot="bonds-empty-state" className="flex flex-col gap-2 p-6">
      <h1 className="text-[20px]/[28px] font-semibold text-primary-t">
        No bond market is open right now
      </h1>
      <p className="text-[14px]/[20px] text-secondary-t">
        Olympus opens reserve bond markets from time to time. While one is open, you can buy OHM
        below spot here and claim it 8 days later.
      </p>
      {last && <p className="text-[13px]/[18px] text-secondary-t">{lastMarketLine(last)}</p>}
      {!isConnected && (
        <p className="text-[13px]/[18px] text-tertiary-t">
          Connect a wallet to see bonds you're still waiting to claim.
        </p>
      )}
    </Card>
  );
}

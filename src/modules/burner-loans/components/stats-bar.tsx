import { Card } from "@/components/ui/card";
import type { BurnerMarket } from "@/lib/hooks/burner-loans/useBurnerLoansMarkets";
import { formatBps, formatOhm, termDays } from "../utils/format";

/** Market terms at a glance: what's left to borrow and the fixed terms. */
export function BurnerStatsBar({
  market,
  roomOhm,
  isLoading,
}: {
  market?: BurnerMarket;
  roomOhm?: bigint;
  isLoading: boolean;
}) {
  const stats = [
    {
      label: "Available to borrow",
      value: roomOhm !== undefined ? `${formatOhm(roomOhm, 0)} OHM` : "—",
    },
    { label: "Term", value: market ? `${termDays(market.config.termLength)} days` : "—" },
    { label: "Max LTV", value: market ? formatBps(market.config.maxLtvBps) : "—" },
    {
      label: "Upfront fee",
      value: market?.feeConfig ? formatBps(market.feeConfig.baseFeeBps) : "—",
    },
  ];
  return (
    <div data-slot="burner-stats-bar" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label} className="flex flex-col gap-1 px-6 py-5">
          <p className="text-base font-normal text-secondary-t">{stat.label}</p>
          <p className="text-xl/[24px] font-semibold tracking-[0.2px]">
            {isLoading ? "-" : stat.value}
          </p>
        </Card>
      ))}
    </div>
  );
}

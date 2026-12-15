import { claimDate, discount, formatUtc } from "@/lib/bonds/bond-math";
import { fmt, fmtDuration, fmtPct } from "@/lib/bonds/format";
import type { ReserveBondMarket } from "@/lib/hooks/bonds/useReserveBondMarkets";
import { useEpochCountdown } from "@/lib/hooks/useEpochCountdown";
import { cn } from "@/lib/utils";

function Stat({
  label,
  value,
  sub,
  valueClassName,
}: {
  label: string;
  value: string;
  sub: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-2xl border border-a3-b bg-surface-a3 p-4">
      <span className="text-[12px]/[16px] text-secondary-t">{label}</span>
      <span
        className={cn(
          "text-[20px]/[28px] font-semibold text-primary-t tabular-nums",
          valueClassName,
        )}
      >
        {value}
      </span>
      <span className="text-[12px]/[16px] text-tertiary-t">{sub}</span>
    </div>
  );
}

export function BondMarketHeader({
  market,
  markets,
  spot,
  onSelect,
}: {
  market: ReserveBondMarket;
  markets: ReserveBondMarket[];
  spot?: number;
  onSelect(id: bigint): void;
}) {
  const { symbol } = market.quoteToken;
  const left = useEpochCountdown(market.concludesSec);
  const nowSec = Date.now() / 1000;
  // useEpochCountdown starts at zero until its effect runs; fall back to the clock.
  const closesIn =
    left.days + left.hours + left.minutes > 0
      ? left.days > 0
        ? `${left.days}d ${left.hours}h`
        : `${left.hours}h ${left.minutes}m`
      : fmtDuration(market.concludesSec - nowSec);
  const disc = discount(market.price, spot);
  const floorDisc = discount(market.floor, spot);
  const total = market.capacityOhm + market.soldOhm;
  const vestingDays = Math.round(market.vestingSec / 86_400);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="text-[24px]/[32px] font-semibold text-primary-t">Pay {symbol}, get OHM</h1>
        <span className="rounded-full bg-green/15 px-2.5 py-0.5 text-[12px]/[16px] font-semibold text-green">
          Live
        </span>
        <span className="text-[13px]/[18px] text-secondary-t">
          Closes in <span className="font-semibold text-primary-t">{closesIn}</span> ·{" "}
          {formatUtc(market.concludesSec)}
        </span>
        {markets.length > 1 && (
          <div className="flex gap-1.5">
            {markets.map((m) => (
              <button
                key={String(m.id)}
                type="button"
                onClick={() => onSelect(m.id)}
                aria-pressed={m.id === market.id}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[12px]/[16px] font-medium",
                  m.id === market.id
                    ? "border-a20-b text-primary-t"
                    : "border-a5-b text-tertiary-t",
                )}
              >
                {m.quoteToken.symbol} #{String(m.id)}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Bond price"
          value={`${fmt(market.price, 2)} ${symbol}`}
          sub={spot !== undefined ? `Spot ${fmt(spot, 2)} ${symbol} (PRICE)` : "Spot unavailable"}
        />
        <Stat
          label="Discount"
          value={disc === undefined ? "—" : fmtPct(disc)}
          valueClassName={disc === undefined ? undefined : disc >= 0 ? "text-green" : "text-orange"}
          sub={`Floor ${fmt(market.floor, 2)} ${symbol}${floorDisc !== undefined ? ` (${fmtPct(floorDisc)} off spot)` : ""}`}
        />
        <Stat
          label="Claimable from"
          value={formatUtc(claimDate(nowSec, market.vestingSec))}
          sub={`${vestingDays}-day term, rounded to midnight UTC`}
        />
        <Stat
          label="Capacity left"
          value={`${fmt(market.capacityOhm, 0)} OHM`}
          sub={`${fmt(market.soldOhm, 0)} of ${fmt(total, 0)} OHM sold`}
        />
      </div>
    </div>
  );
}

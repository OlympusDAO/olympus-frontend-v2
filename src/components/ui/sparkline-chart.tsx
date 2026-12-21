import { useId, useMemo, useState } from "react";
import { Curve } from "recharts";
import type { Format } from "@number-flow/react";
import { cn } from "@/lib/utils";
import { NumberFlow } from "@/components/ui/number-flow";

interface SparklineChartProps {
  data: { date: string; [key: string]: string | number }[];
  dataKey: string;
  isPositive: boolean;
  className?: string;
  valueLabel?: string;
  valueFormat?: Format;
}

const DEFAULT_VALUE_FORMAT: Format = {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
};

const tooltipDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "long",
  day: "numeric",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZoneName: "short",
});

function SparkTooltip({
  date,
  value,
  color,
  valueLabel,
  valueFormat,
}: {
  date: string;
  value: number;
  color: string;
  valueLabel?: string;
  valueFormat: Format;
}) {
  const timestamp = Date.parse(date);
  const dateStr = Number.isFinite(timestamp) ? tooltipDate.format(timestamp) : date;
  return (
    <div className="bg-surface-tooltip shadow-tooltip flex flex-col gap-1.5 rounded-[20px] px-3 py-2">
      {dateStr && (
        <p className="text-secondary-t text-center text-xs/4 font-semibold whitespace-nowrap">
          {dateStr}
        </p>
      )}
      <div className="flex w-full items-center justify-between gap-4">
        <div className="flex items-center gap-1.5">
          {color && (
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
          )}
          {valueLabel && (
            <span className="text-secondary-t text-xs/4 font-normal whitespace-nowrap">
              {valueLabel}
            </span>
          )}
        </div>
        <NumberFlow
          value={value}
          format={valueFormat}
          className="text-primary-t text-xs/4 font-semibold whitespace-nowrap"
        />
      </div>
    </div>
  );
}

export function SparklineChart({
  data,
  dataKey,
  isPositive,
  className,
  valueLabel,
  valueFormat = DEFAULT_VALUE_FORMAT,
}: SparklineChartProps) {
  const id = useId();
  const gradientId = `spark-grad-${id}`;
  const [active, setActive] = useState<number | null>(null);
  const color = isPositive ? "var(--green)" : "var(--red)";
  // A fixed viewBox scales with the card without a layout read or a resize pass.
  const points = useMemo(() => {
    const values = data.map((row) => Number(row[dataKey]));
    const min = Math.min(...values);
    const span = Math.max(...values) - min;
    return values.map((value, i) => ({
      x: (i * 220) / Math.max(1, values.length - 1),
      y: span ? 54 - ((value - min) / span) * 52 : 28,
    }));
  }, [data, dataKey]);
  const index = Math.min(active ?? 0, points.length - 1);
  const point = active === null ? undefined : points[index];

  return (
    <div
      data-slot="sparkline-chart"
      className={cn(
        "relative w-55 h-14 max-xs:w-full max-xs:h-10 shrink-0 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-a20-b",
        className,
      )}
    >
      {points.length > 1 && (
        <>
          <svg
            aria-hidden="true"
            className="size-full"
            viewBox="0 0 220 56"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.3} />
                <stop offset="100%" stopColor={color} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <Curve
              type="monotoneX"
              points={points}
              baseLine={56}
              fill={`url(#${gradientId})`}
              stroke="none"
            />
            <Curve
              type="monotoneX"
              points={points}
              fill="none"
              stroke={color}
              strokeWidth={1.5}
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <input
            type="range"
            aria-label={valueLabel ?? "Chart"}
            aria-valuetext={`${data[index].date}: ${data[index][dataKey]}`}
            className="absolute inset-0 size-full cursor-crosshair opacity-0"
            min={0}
            max={points.length - 1}
            value={index}
            onChange={(event) => setActive(event.currentTarget.valueAsNumber)}
            onFocus={() => setActive((current) => current ?? 0)}
            onBlur={() => setActive(null)}
            onPointerMove={(event) => {
              const { left, width } = event.currentTarget.getBoundingClientRect();
              if (width)
                setActive(
                  Math.max(0, Math.round(((event.clientX - left) / width) * (points.length - 1))),
                );
            }}
            onPointerLeave={(event) => {
              if (event.currentTarget !== document.activeElement) setActive(null);
            }}
          />
          {point && (
            <>
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 size-full overflow-visible"
              >
                <line
                  x1={`${(point.x / 220) * 100}%`}
                  x2={`${(point.x / 220) * 100}%`}
                  y2="100%"
                  stroke="var(--border-a20)"
                />
                <circle
                  cx={`${(point.x / 220) * 100}%`}
                  cy={`${(point.y / 56) * 100}%`}
                  r={3}
                  fill={color}
                />
              </svg>
              <div className="pointer-events-none absolute bottom-full right-0 z-10 pb-2">
                <SparkTooltip
                  date={data[index].date}
                  value={Number(data[index][dataKey])}
                  color={color}
                  valueLabel={valueLabel}
                  valueFormat={valueFormat}
                />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

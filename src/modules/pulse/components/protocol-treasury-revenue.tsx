import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { NumberFlow } from "@/components/ui/number-flow";
import { useRevenueCounter } from "@/modules/pulse/hooks/useRevenueCounter";
import { getWeekStartUTC } from "@/lib/liveness/epoch.ts";
import marbleBgLightDesktop from "@/assets/treasury-revenue-light-desktop.webp";
import marbleBgDarkDesktop from "@/assets/treasury-revenue-dark-desktop.webp";
import marbleBgLightTablet from "@/assets/treasury-revenue-light-tablet.webp";
import marbleBgDarkTablet from "@/assets/treasury-revenue-dark-tablet.webp";
import marbleBgLightMobile from "@/assets/treasury-revenue-light-mobile.webp";
import marbleBgDarkMobile from "@/assets/treasury-revenue-dark-mobile.webp";
import { useTheme } from "@/components/theme-provider.tsx";

type Breakpoint = "mobile" | "tablet" | "desktop";

function useBreakpoint(): Breakpoint {
  const getBreakpoint = (): Breakpoint => {
    if (window.matchMedia("(max-width: 639.5px)").matches) return "mobile";
    if (window.matchMedia("(max-width: 1023.5px)").matches) return "tablet";
    return "desktop";
  };

  const [breakpoint, setBreakpoint] = useState<Breakpoint>(getBreakpoint);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 639.5px)");
    const tabletQuery = window.matchMedia("(max-width: 1023.5px)");
    const handler = () => setBreakpoint(getBreakpoint());
    mobileQuery.addEventListener("change", handler);
    tabletQuery.addEventListener("change", handler);
    return () => {
      mobileQuery.removeEventListener("change", handler);
      tabletQuery.removeEventListener("change", handler);
    };
  }, []);

  return breakpoint;
}

const marbleBg = {
  light: {
    desktop: marbleBgLightDesktop,
    tablet: marbleBgLightTablet,
    mobile: marbleBgLightMobile,
  },
  dark: { desktop: marbleBgDarkDesktop, tablet: marbleBgDarkTablet, mobile: marbleBgDarkMobile },
};

export function ProtocolTreasuryRevenue() {
  const { displayValue, weeklyTotal, coverageComplete, isLoading } = useRevenueCounter();
  const { resolvedTheme } = useTheme();
  const breakpoint = useBreakpoint();

  if (isLoading) {
    return (
      <Card className="p-6 flex items-center justify-between">
        <div>
          <Skeleton className="mb-1 h-5 w-36" />
          <Skeleton className="mb-1 h-10 w-48" />
          <Skeleton className="h-3 w-64" />
        </div>
        <div className="flex items-center gap-x-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="border border-a5-b bg-surface-a3 px-4 py-3 rounded-[12px]">
              <Skeleton className="mb-1 h-5 w-20" />
              <Skeleton className="h-8 w-28" />
            </div>
          ))}
        </div>
      </Card>
    );
  }

  const perSecond = weeklyTotal / (7 * 24 * 60 * 60);
  const perHour = weeklyTotal / (7 * 24);

  const weekStartLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "shortOffset",
  }).format(getWeekStartUTC());

  return (
    <Card
      className="p-6 flex items-center justify-between max-md:flex-col max-md:items-start max-md:gap-6 bg-surface-bg-l2"
      style={{
        backgroundImage: `url(${marbleBg[resolvedTheme][breakpoint]})`,
        backgroundSize: breakpoint === "desktop" ? "60% 100%" : "cover",
        backgroundPosition: "left",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div>
        <p className="mb-1 text-sm font-semibold">Treasury Revenue</p>
        <NumberFlow
          value={displayValue}
          format={{ notation: "standard", minimumFractionDigits: 2, maximumFractionDigits: 2 }}
          className="text-[32px]/[40px] font-semibold [--number-flow-char-height:1.25em]"
        />
        <p className="text-xs font-normal text-secondary-t mt-0.5">
          Estimated yield since {weekStartLabel}
          {!coverageComplete ? " · incomplete rate coverage" : ""}
        </p>
      </div>
      <div className="flex items-center gap-3 max-md:grid max-md:grid-cols-2 max-md:w-full">
        <div className="border border-a5-b bg-surface-a3 px-4 py-3 rounded-[12px]">
          <p className="text-sm font-normal text-secondary-t mb-1">Per Second</p>
          <NumberFlow value={perSecond} className="text-2xl font-semibold" />
        </div>
        <div className="border border-a5-b bg-surface-a3 px-4 py-3 rounded-[12px]">
          <p className="text-sm font-normal text-secondary-t mb-1">Per Hour</p>
          <NumberFlow value={perHour} className="text-2xl font-semibold" />
        </div>
        <div className="border border-a5-b bg-surface-a3 px-4 py-3 rounded-[12px]">
          <p className="text-sm font-normal text-secondary-t mb-1">Per Day</p>
          <NumberFlow value={weeklyTotal / 7} className="text-2xl font-semibold" />
        </div>
        <div className="border border-a5-b bg-surface-a3 px-4 py-3 rounded-[12px]">
          <p className="text-sm font-normal text-secondary-t mb-1">Per Week</p>
          <NumberFlow value={weeklyTotal} className="text-2xl font-semibold" />
        </div>
      </div>
    </Card>
  );
}

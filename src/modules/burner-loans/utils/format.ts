import { formatUnits, parseUnits } from "viem";
import { WAD } from "@/lib/hooks/burner-loans/burner-math";

export function toNumber(value: bigint, decimals: number): number {
  return Number(formatUnits(value, decimals));
}

export function formatAmount(value: bigint, decimals: number, maxFraction = 2): string {
  return toNumber(value, decimals).toLocaleString("en-US", {
    minimumFractionDigits: Math.min(2, maxFraction),
    maximumFractionDigits: maxFraction,
  });
}

export const formatOhm = (value: bigint, maxFraction = 2) => formatAmount(value, 9, maxFraction);

/** PRICE-scale (18 decimals) USD value. */
export function formatUsd(value: bigint): string {
  return `$${toNumber(value, 18).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatHealth(health: bigint | undefined): string {
  if (health === undefined) return "—";
  if (health > WAD * 100n) return "> 100";
  return toNumber(health, 18).toFixed(2);
}

export function formatBps(bps: number): string {
  return `${(bps / 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;
}

export function formatPercentChange(from: bigint, to: bigint): string {
  if (from === 0n) return "";
  const pct = ((toNumber(to, 18) - toNumber(from, 18)) / toNumber(from, 18)) * 100;
  return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%`;
}

export function formatDate(unix: number): string {
  return new Date(unix * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatShortDate(unix: number): string {
  return new Date(unix * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateTimeUtc(unix: number): string {
  const d = new Date(unix * 1000);
  const time = d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  });
  return `${formatDate(unix)} at ${time} UTC`;
}

export function formatDuration(seconds: number): string {
  const abs = Math.abs(seconds);
  const days = Math.floor(abs / 86_400);
  if (days >= 1) return `${days} day${days === 1 ? "" : "s"}`;
  const hours = Math.floor(abs / 3600);
  if (hours >= 1) return `${hours} hour${hours === 1 ? "" : "s"}`;
  const minutes = Math.max(1, Math.floor(abs / 60));
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

export function termDays(termLength: number): number {
  return Math.round(termLength / 86_400);
}

/** Parses user input; returns 0n for empty or invalid text. */
export function parseAmount(value: string, decimals: number): bigint {
  if (!value) return 0n;
  try {
    return parseUnits(value, decimals);
  } catch {
    return 0n;
  }
}

export function toInputValue(value: bigint, decimals: number): string {
  if (value === 0n) return "";
  return formatUnits(value, decimals);
}

/** Input value rounded down to `places` decimals, for percentage presets (never above the source). */
export function toRoundedInputValue(value: bigint, decimals: number, places = 2): string {
  const step = decimals > places ? 10n ** BigInt(decimals - places) : 1n;
  return toInputValue((value / step) * step, decimals);
}

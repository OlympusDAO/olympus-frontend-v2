/** "3,886.20" */
export function fmt(n: number, decimals: number): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** "3.2%" / "−0.9%" (typographic minus) */
export function fmtPct(share: number, decimals = 1): string {
  const s = fmt(Math.abs(share) * 100, decimals);
  return share < 0 && s !== fmt(0, decimals) ? `−${s}%` : `${s}%`;
}

/** Two most significant units: "7d 3h", "14h 20m", "20m". */
export function fmtDuration(sec: number): string {
  const total = Math.max(0, Math.floor(sec / 60));
  const d = Math.floor(total / 1440);
  const h = Math.floor((total % 1440) / 60);
  const m = total % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

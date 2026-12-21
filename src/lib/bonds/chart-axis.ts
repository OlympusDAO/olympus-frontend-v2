const H = 3600;
const DAY = 24 * H;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Markets this short fit the chart whole. */
const FULL_SPAN_MAX = 2 * DAY;
/** How far past now a long market's chart looks, as a share of the time so far. */
const LOOKAHEAD_SHARE = 0.45;
const MIN_LOOKAHEAD = 3 * H;

/**
 * Where the chart's time axis ends. Short markets show open to close. Long
 * ones show open to a little past now, so what has happened keeps most of
 * the width instead of a sliver beside days of flat projection.
 */
export function chartViewEnd({
  openSec,
  closeSec,
  nowSec,
  floorHitSec,
}: {
  openSec: number;
  closeSec: number;
  nowSec: number;
  /** When the projection reaches the floor; the view reaches it too. */
  floorHitSec?: number;
}): number {
  if (closeSec - openSec <= FULL_SPAN_MAX) return closeSec;
  let look = Math.max((nowSec - openSec) * LOOKAHEAD_SHARE, MIN_LOOKAHEAD);
  if (floorHitSec !== undefined && floorHitSec > nowSec) {
    look = Math.max(look, (floorHitSec - nowSec) * 1.15);
  }
  return Math.min(closeSec, nowSec + look);
}

const STEPS = [H, 2 * H, 3 * H, 4 * H, 6 * H, 12 * H, DAY, 2 * DAY, 7 * DAY];

export type TimeTick = { t: number; label: string; day: boolean };

const dayLabel = (d: Date) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
const hhmm = (d: Date) =>
  `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;

/**
 * UTC-aligned ticks between start and end, at the finest step that keeps
 * labels at least `minGapPx` apart. Midnights are labeled with the date.
 */
export function timeTicks(
  startSec: number,
  endSec: number,
  plotW: number,
  minGapPx: number,
): TimeTick[] {
  const span = endSec - startSec;
  if (!(span > 0) || !(plotW > 0)) return [];
  const step =
    STEPS.find((s) => (s / span) * plotW >= minGapPx) ??
    Math.ceil(((minGapPx / plotW) * span) / (7 * DAY)) * 7 * DAY;
  const ticks: TimeTick[] = [];
  for (let t = Math.ceil(startSec / step) * step; t <= endSec; t += step) {
    const d = new Date(t * 1000);
    const day = t % DAY === 0;
    ticks.push({ t, label: day ? dayLabel(d) : hhmm(d), day });
  }
  return ticks;
}

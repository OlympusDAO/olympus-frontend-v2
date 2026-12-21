import { describe, expect, it } from "vitest";
import { chartViewEnd, timeTicks } from "@/lib/bonds/chart-axis";

const H = 3600;
const D = 24 * H;
// Sepolia market 1: Dec 21 05:54 to Dec 28 07:53 UTC
const OPEN = 1_797_832_476;
const CLOSE = 1_798_444_392;

describe("chartViewEnd", () => {
  it("shows the whole market when it's two days or shorter", () => {
    expect(chartViewEnd({ openSec: 0, closeSec: 26 * H, nowSec: 2 * H })).toBe(26 * H);
  });

  it("keeps most of a long market's chart for what has happened", () => {
    const nowSec = OPEN + 9 * H;
    const end = chartViewEnd({ openSec: OPEN, closeSec: CLOSE, nowSec });
    expect(end).toBeLessThan(CLOSE);
    const pastShare = (nowSec - OPEN) / (end - OPEN);
    expect(pastShare).toBeGreaterThan(0.6);
    expect(pastShare).toBeLessThan(0.8);
  });

  it("reaches the floor when the price is still sliding toward it", () => {
    const nowSec = OPEN + 10 * 60;
    const floorHitSec = OPEN + 3.6 * H;
    const end = chartViewEnd({ openSec: OPEN, closeSec: CLOSE, nowSec, floorHitSec });
    expect(end).toBeGreaterThan(floorHitSec);
  });

  it("never runs past close", () => {
    const nowSec = CLOSE - 2 * H;
    expect(chartViewEnd({ openSec: OPEN, closeSec: CLOSE, nowSec })).toBe(CLOSE);
  });
});

describe("timeTicks", () => {
  const gapsOk = (ticks: { t: number }[], start: number, end: number, plotW: number, gap: number) =>
    ticks.every((tk, i) => i === 0 || ((tk.t - ticks[i - 1].t) / (end - start)) * plotW >= gap);

  it("labels days across a week on a narrow chart", () => {
    const ticks = timeTicks(OPEN, CLOSE, 433, 52);
    expect(ticks.map((t) => t.label)).toEqual([
      "Dec 22",
      "Dec 23",
      "Dec 24",
      "Dec 25",
      "Dec 26",
      "Dec 27",
      "Dec 28",
    ]);
    expect(gapsOk(ticks, OPEN, CLOSE, 433, 52)).toBe(true);
  });

  it("labels hours within a day, and the date at midnight", () => {
    const start = OPEN + 12 * H; // Dec 21 17:54
    const end = start + 13 * H; // Dec 22 06:54
    const ticks = timeTicks(start, end, 433, 52);
    expect(ticks.map((t) => t.label)).toEqual([
      "18:00",
      "20:00",
      "22:00",
      "Dec 22",
      "02:00",
      "04:00",
      "06:00",
    ]);
    expect(ticks.find((t) => t.label === "Dec 22")?.day).toBe(true);
    expect(gapsOk(ticks, start, end, 433, 52)).toBe(true);
  });

  it("never crowds labels closer than the gap", () => {
    for (const span of [H, 5 * H, 30 * H, 3 * D, 20 * D]) {
      for (const plotW of [200, 433, 650]) {
        const ticks = timeTicks(OPEN, OPEN + span, plotW, 52);
        expect(gapsOk(ticks, OPEN, OPEN + span, plotW, 52)).toBe(true);
      }
    }
  });
});

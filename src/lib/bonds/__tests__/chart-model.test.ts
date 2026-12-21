import { describe, expect, it } from "vitest";
import { buildBondChartModel } from "@/lib/bonds/chart-model";
import { sampleInput } from "./chart-model.fixtures";

const H = 3600;

describe("buildBondChartModel", () => {
  it("draws a jump at every purchase between open and now", () => {
    const m = buildBondChartModel(sampleInput());
    expect(m.bondPath).toHaveLength(12);
    expect(m.bondPath[0]).toEqual({ t: 0, p: 22.4 });
    expect(m.bondPath[3]).toEqual({ t: 3.2 * H, p: 22.14 });
    expect(m.bondPath[4]).toEqual({ t: 3.2 * H, p: 22.29 });
    expect(m.bondPath.at(-1)?.t).toBe(11.67 * H);
  });

  it("tracks OHM sold against an even pace", () => {
    const m = buildBondChartModel(sampleInput());
    expect(m.soldNow).toBeCloseTo(640, 6);
    expect(Math.round(m.evenPaceNow)).toBe(673);
    expect(m.sold.at(-1)?.cumOhm).toBeCloseTo(640, 6);
  });

  it("counts sales the indexer hasn't caught up on yet", () => {
    const m = buildBondChartModel({ ...sampleInput(), soldOhm: 713.46 });
    expect(m.soldNow).toBeCloseTo(713.46, 6);
    expect(m.sold.at(-1)).toEqual({ t: 11.67 * H, cumOhm: 713.46 });
    expect(m.hoverAt(20 * H)).toMatchObject({ kind: "projected", soldOhm: 713.46 });
  });

  it("has one discount zone when spot stays above the bond", () => {
    const m = buildBondChartModel(sampleInput());
    expect(m.zones).toHaveLength(1);
    expect(m.zones[0].sign).toBe(1);
  });

  it("splits into a discount and a premium zone when spot drops below", () => {
    const m = buildBondChartModel(sampleInput("premium"));
    expect(m.zones.map((z) => z.sign)).toEqual([1, -1]);
  });

  it("projects down to the floor, then flat to close", () => {
    const m = buildBondChartModel(sampleInput());
    expect(m.floorHitSec).toBeGreaterThan(11.67 * H);
    expect(m.projection.at(-1)).toEqual({ t: 26 * H, p: 21.28 });
    expect(m.projection[1].p).toBeCloseTo(21.28, 6);
    expect(m.onFloorSinceSec).toBeUndefined();
  });

  it("knows how long the bond has sat on the floor", () => {
    const input = {
      ...sampleInput(),
      nowSec: 17 * H,
      bondNow: 21.28,
      bondNowUnclamped: 21.9 - 0.1206 * 7.9,
    };
    const m = buildBondChartModel(input);
    expect(m.floorHitSec).toBeUndefined();
    expect((m.onFloorSinceSec ?? 0) / H).toBeCloseTo(9.1 + (21.9 - 21.28) / 0.1206, 1);
    expect(m.bondPath.at(-1)).toEqual({ t: 17 * H, p: 21.28 });
  });

  it("draws purchases flat without indexer prices", () => {
    const m = buildBondChartModel(sampleInput("bare"));
    expect(m.bondPath).toHaveLength(7);
    expect(m.spotPath).toEqual([]);
    expect(m.zones).toEqual([]);
  });

  it("draws spot only at now when purchases lack it", () => {
    const input = { ...sampleInput("bare"), spotNow: 22.31 };
    const m = buildBondChartModel(input);
    expect(m.spotPath).toEqual([{ t: 11.67 * H, p: 22.31 }]);
    expect(m.zones).toEqual([]);
  });

  it("snaps hover to a nearby purchase", () => {
    const m = buildBondChartModel(sampleInput());
    const h = m.hoverAt(3.25 * H);
    expect(h.kind).toBe("purchase");
    if (h.kind === "purchase") expect(h.purchase.payoutOhm).toBe(165.5);
  });

  it("reads past and projected points between purchases", () => {
    const m = buildBondChartModel(sampleInput());
    const past = m.hoverAt(6.2 * H);
    expect(past.kind).toBe("past");
    if (past.kind === "past") {
      expect(past.soldOhm).toBeCloseTo(132.4 + 165.5 + 88.3, 6);
      expect(past.discount).toBeGreaterThan(0);
    }
    const future = m.hoverAt(20 * H);
    expect(future.kind).toBe("projected");
    if (future.kind === "projected") expect(future.bond).toBeCloseTo(21.28, 6);
  });

  it("pads the y domain around every price", () => {
    const [lo, hi] = buildBondChartModel(sampleInput()).yDomain;
    expect(lo).toBeLessThan(21.28);
    expect(hi).toBeGreaterThan(22.44);
  });
});

describe("buildBondChartModel when purchases aren't indexed", () => {
  // 40 OHM sold at times the chain can't say; it only gives the state now
  const input = {
    ...sampleInput("bare"),
    purchases: [],
    historyUnknown: true,
    soldOhm: 40,
    bondNow: 21.28,
    bondNowUnclamped: 21.0,
  };

  it("draws the bond price from now only", () => {
    expect(buildBondChartModel(input).bondPath).toEqual([{ t: 11.67 * H, p: 21.28 }]);
  });

  it("doesn't guess how long the price has sat on the floor", () => {
    expect(buildBondChartModel(input).onFloorSinceSec).toBeUndefined();
  });

  it("shows sales as a total now, not as steps", () => {
    const m = buildBondChartModel(input);
    expect(m.sold).toEqual([{ t: 11.67 * H, cumOhm: 40 }]);
    expect(m.soldNow).toBe(40);
  });

  it("has nothing to show when hovering the past", () => {
    expect(buildBondChartModel(input).hoverAt(4 * H)).toEqual({ kind: "past", t: 4 * H });
  });
});

import { describe, expect, it } from "vitest";
import { fmt, fmtDuration, fmtPct } from "@/lib/bonds/format";

describe("bond formatters", () => {
  it("groups thousands with fixed decimals", () => {
    expect(fmt(3886.2, 2)).toBe("3,886.20");
    expect(fmt(180, 0)).toBe("180");
  });
  it("formats signed percentages with a real minus", () => {
    expect(fmtPct(0.0322)).toBe("3.2%");
    expect(fmtPct(-0.0089)).toBe("−0.9%");
  });
  it("formats durations at two units", () => {
    expect(fmtDuration(7 * 86400 + 3 * 3600 + 120)).toBe("7d 3h");
    expect(fmtDuration(14 * 3600 + 20 * 60)).toBe("14h 20m");
    expect(fmtDuration(20 * 60 + 5)).toBe("20m");
    expect(fmtDuration(-5)).toBe("0m");
  });
});

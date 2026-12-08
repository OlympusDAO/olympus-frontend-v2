import { fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sampleInput } from "@/lib/bonds/__tests__/chart-model.fixtures";
import { render, screen } from "@/test/test-utils";
import { BondPriceChart } from "../bond-price-chart";

const chart = () => screen.getAllByRole("img")[0];

describe("BondPriceChart", () => {
  it("draws every purchase and the discount at now", () => {
    const { container } = render(<BondPriceChart input={sampleInput()} quoteSymbol="USDe" />);
    expect(container.querySelectorAll("[data-purchase]")).toHaveLength(5);
    expect(chart()).toHaveAccessibleName(/off spot/);
    expect(screen.getByText(/Floor in ~/)).toBeInTheDocument();
  });

  it("calls out a bond priced above spot", () => {
    render(<BondPriceChart input={sampleInput("premium")} quoteSymbol="USDe" />);
    expect(chart()).toHaveAccessibleName(/above spot/);
  });

  it("draws without spot and without indexer prices", () => {
    const { container } = render(<BondPriceChart input={sampleInput("bare")} quoteSymbol="USDe" />);
    expect(container.querySelectorAll("[data-zone]")).toHaveLength(0);
    expect(container.querySelectorAll("[data-purchase]")).toHaveLength(5);
    expect(chart()).toHaveAccessibleName(/Bond price/);
  });

  it("shows a purchase when hovering near it", () => {
    render(<BondPriceChart input={sampleInput()} quoteSymbol="USDe" />);
    // 720px default width, 52px left pad, 648px plot: 3.2h of 26h
    fireEvent.mouseMove(chart(), { clientX: 52 + (3.2 / 26) * 648 });
    expect(screen.getByText(/^Purchase ·/)).toBeInTheDocument();
    expect(screen.getByText("165.50 OHM")).toBeInTheDocument();
  });

  it("previews how a purchase would lift the price", () => {
    render(<BondPriceChart input={sampleInput()} quoteSymbol="USDe" previewPayoutOhm={120} />);
    expect(screen.getByText(/Your bond →/)).toBeInTheDocument();
  });

  it("keeps the preview label inside the plot early in a market", () => {
    const early = { ...sampleInput(), nowSec: 0.5 * 3600 };
    render(<BondPriceChart input={early} quoteSymbol="USDe" previewPayoutOhm={120} />);
    const label = screen.getByText(/Your bond →/);
    expect(label).toHaveAttribute("text-anchor", "start");
    // 720px default width, 52px left pad: now sits ~12px into the plot
    expect(Number(label.getAttribute("x"))).toBeGreaterThan(52 + (0.5 / 26) * 648);
  });

  it("says how long the bond has sat on the floor", () => {
    const H = 3600;
    const input = {
      ...sampleInput(),
      nowSec: 17 * H,
      bondNow: 21.28,
      bondNowUnclamped: 21.9 - 0.1206 * 7.9,
    };
    render(<BondPriceChart input={input} quoteSymbol="USDe" />);
    expect(screen.getByText(/On the floor for/)).toBeInTheDocument();
  });
});

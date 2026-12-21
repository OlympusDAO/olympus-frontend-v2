import { fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sampleInput, weekInput } from "@/lib/bonds/__tests__/chart-model.fixtures";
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

  describe("a week-long market", () => {
    it("keeps axis labels apart and gives most of the width to what has happened", () => {
      const { container } = render(<BondPriceChart input={weekInput()} quoteSymbol="testUSDe" />);
      const xs = [...container.querySelectorAll("[data-xtick]")]
        .map((el) => Number(el.getAttribute("x")))
        .sort((a, b) => a - b);
      expect(xs.length).toBeGreaterThan(3);
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(48);
      const now = screen.getByText(/^Now /);
      expect(Number(now.getAttribute("x")) / 720).toBeGreaterThan(0.55);
      expect(screen.queryByText(/^Close/)).not.toBeInTheDocument();
    });

    it("keeps the floor pill off the now marker and the discount bracket", () => {
      const { container } = render(<BondPriceChart input={weekInput()} quoteSymbol="testUSDe" />);
      const pill = container.querySelector("[data-floor-pill]");
      const left = Number(/translate\(([\d.]+)/.exec(pill?.getAttribute("transform") ?? "")?.[1]);
      const right = left + Number(pill?.querySelector("rect")?.getAttribute("width"));
      // 720px default width: now sits 1/1.45 of the way along the 648px plot, its bracket 16px right
      const nowX = 52 + 648 / 1.45;
      expect(right < nowX - 6 || left > nowX + 16 + 4).toBe(true);
    });

    it("says when the price reached the floor", () => {
      render(<BondPriceChart input={weekInput()} quoteSymbol="testUSDe" />);
      expect(screen.getByText(/on the floor since 09:31 UTC/)).toBeInTheDocument();
    });

    it("scales sales to the window it shows", () => {
      render(<BondPriceChart input={weekInput()} quoteSymbol="testUSDe" />);
      expect(screen.getByText(/of 100 OHM$/)).toBeInTheDocument();
    });

    it("says so instead of guessing when purchases aren't indexed", () => {
      const input = { ...weekInput(), historyUnknown: true, soldOhm: 2.35 };
      render(<BondPriceChart input={input} quoteSymbol="testUSDe" />);
      expect(screen.getByText(/Purchases on this network aren't indexed/)).toBeInTheDocument();
      expect(screen.queryByText(/Nobody has bought/)).not.toBeInTheDocument();
      expect(screen.queryByText(/On the floor for/)).not.toBeInTheDocument();
      fireEvent.mouseMove(chart(), { clientX: 60 });
      expect(screen.getByText("Not indexed")).toBeInTheDocument();
    });
  });
});

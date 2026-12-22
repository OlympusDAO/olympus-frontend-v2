import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { SparklineChart } from "./sparkline-chart";

it("draws flat data immediately and exposes the selected date and value", () => {
  const data = [
    { date: "2026-01-01", price: 14 },
    { date: "2026-01-02", price: 14 },
  ];
  const { container, rerender } = render(
    <SparklineChart data={data} dataKey="price" valueLabel="OHM Price" isPositive />,
  );
  const paths = container.querySelectorAll("path");
  expect(paths).toHaveLength(2);
  expect(paths[0].getAttribute("d")).toContain("Z");
  expect(paths[1].getAttribute("d")).not.toContain("NaN");
  const slider = screen.getByRole("slider", { name: "OHM Price" });
  act(() => slider.focus());
  fireEvent.change(slider, { target: { value: "1" } });
  fireEvent.pointerLeave(slider);
  expect(slider).toHaveAttribute("aria-valuetext", "2026-01-02: 14");
  expect(screen.getByText(/January 2, 2026/)).toBeVisible();
  expect(container.querySelector("line")).toHaveAttribute("stroke", "var(--border-a20)");
  act(() => slider.blur());
  expect(screen.queryByText(/January 2, 2026/)).toBeNull();
  rerender(<SparklineChart data={[]} dataKey="price" isPositive />);
  expect(container.querySelector("path")).toBeNull();
});

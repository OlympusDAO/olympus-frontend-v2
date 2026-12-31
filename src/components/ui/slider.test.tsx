import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Slider } from "./slider";

function Harness() {
  const [value, setValue] = useState(50);
  return (
    <>
      <Slider value={value} onValueChange={setValue} min={0} max={100} step={1} />
      <output>{value}</output>
    </>
  );
}

describe("Slider", () => {
  it("reports a single number as the keyboard moves the thumb", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    // Without layout in jsdom the thumb is never positioned, so it stays hidden.
    screen.getByRole("slider", { hidden: true }).focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowLeft}");
    expect(screen.getByRole("status")).toHaveTextContent(/^51$/);

    await user.keyboard("{End}");
    expect(screen.getByRole("status")).toHaveTextContent(/^100$/);
  });
});

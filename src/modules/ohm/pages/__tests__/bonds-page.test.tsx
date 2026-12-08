import { describe, expect, it } from "vitest";
import { render, screen } from "@/test/test-utils";
import { BondsPage } from "../bonds-page";

describe("BondsPage", () => {
  it("renders the Bonds heading", () => {
    render(<BondsPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Bonds" })).toBeInTheDocument();
  });
});

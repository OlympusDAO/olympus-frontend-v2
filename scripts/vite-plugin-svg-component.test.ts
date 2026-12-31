import { describe, expect, it } from "vitest";
import { svgToComponent } from "./vite-plugin-svg-component";

describe("svgToComponent", () => {
  it("camelCases root attributes and keeps the children verbatim", () => {
    const code = svgToComponent(
      `<svg viewBox="0 0 8 8" shape-rendering="crispEdges" xmlns:xlink="x" class="a"><path fill-rule="evenodd" d="M0 0"/></svg>\n`,
    );
    expect(code).toContain(
      `{"viewBox":"0 0 8 8","shapeRendering":"crispEdges","xmlnsXlink":"x","className":"a"}`,
    );
    expect(code).toContain(JSON.stringify(`<path fill-rule="evenodd" d="M0 0"/>`));
  });

  it("reads single-quoted attributes and keeps aria-* and data-* hyphenated", () => {
    const code = svgToComponent(`<svg viewBox='0 0 8 8' aria-hidden="true" data-name="a"></svg>`);
    expect(code).toContain(`{"viewBox":"0 0 8 8","aria-hidden":"true","data-name":"a"}`);
  });

  it("rejects markup it cannot represent", () => {
    expect(() => svgToComponent(`<svg style="color:red"></svg>`)).toThrow(/style/);
    expect(() => svgToComponent("<p>not an svg</p>")).toThrow(/root <svg>/);
  });
});

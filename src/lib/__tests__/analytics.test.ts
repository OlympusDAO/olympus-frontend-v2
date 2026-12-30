import { describe, expect, it } from "vitest";
import { skipToolbarScript } from "../analytics";

function scriptAt(src: string): HTMLScriptElement {
  const script = document.createElement("script");
  script.src = src;
  return script;
}

describe("skipToolbarScript", () => {
  it.each([
    "/panoptes/static/toolbar.js?v=1.447.12&t=1798600000000",
    "/panoptes/static/1.447.12/toolbar.js",
    "https://us-assets.i.posthog.com/static/toolbar.js?v=1.447.12",
    "https://us-assets.i.posthog.com/static/1.447.12/toolbar.js",
  ])("does not load %s", (src) => {
    expect(skipToolbarScript(scriptAt(src))).toBeNull();
  });

  it.each([
    "/panoptes/static/recorder.js?v=1.447.12",
    "/panoptes/static/1.447.12/recorder.js",
    "/panoptes/static/1.447.12/surveys.js",
    "/panoptes/static/1.447.12/exception-autocapture.js",
  ])("loads %s unchanged", (src) => {
    const script = scriptAt(src);
    expect(skipToolbarScript(script)).toBe(script);
  });
});

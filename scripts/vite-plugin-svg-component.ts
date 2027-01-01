import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

const SUFFIX = ".svg?react";

// React keeps `aria-*` and `data-*` hyphenated, unlike every other SVG attribute.
const toPropName = (attribute: string) =>
  /^(aria|data)-/.test(attribute)
    ? attribute
    : attribute.replace(/[-:]([a-z])/g, (_, letter: string) => letter.toUpperCase());

/** Turns SVG markup into the source of a React component that spreads its props on `<svg>`. */
export function svgToComponent(svg: string): string {
  const match = svg.match(/<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/);
  if (!match) throw new Error("expected a single root <svg> element");
  const [, rootAttributes, children] = match;

  const props: Record<string, string> = {};
  for (const [, name, , value] of rootAttributes.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)) {
    // React takes `style` as an object, so a string would only fail at render.
    if (name === "style") throw new Error("inline style on the root <svg> is not supported");
    props[name === "class" ? "className" : toPropName(name)] = value;
  }

  return [
    `import { createElement } from "react";`,
    `const base = ${JSON.stringify(props)};`,
    `const html = { __html: ${JSON.stringify(children.trim())} };`,
    `export default function SvgIcon(props) {`,
    `  return createElement("svg", { ...base, ...props, dangerouslySetInnerHTML: html });`,
    `}`,
  ].join("\n");
}

/** Lets `import Icon from "./icon.svg?react"` resolve to a React component. */
export function svgComponent(): Plugin {
  return {
    name: "svg-component",
    enforce: "pre",
    load(id) {
      if (!id.endsWith(SUFFIX)) return null;
      const file = id.slice(0, -"?react".length);
      try {
        return { code: svgToComponent(readFileSync(file, "utf8")), map: null };
      } catch (error) {
        this.error(`${file}: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
  };
}

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useFrozenWhile } from "../useFrozenWhile";

describe("useFrozenWhile", () => {
  it("holds the value from when it froze, and follows it again once released", () => {
    const { result, rerender } = renderHook(({ v, f }) => useFrozenWhile(v, f), {
      initialProps: { v: 1, f: false },
    });
    expect(result.current).toBe(1);
    rerender({ v: 2, f: true });
    expect(result.current).toBe(2);
    rerender({ v: 3, f: true });
    expect(result.current).toBe(2);
    rerender({ v: 4, f: false });
    expect(result.current).toBe(4);
  });
});

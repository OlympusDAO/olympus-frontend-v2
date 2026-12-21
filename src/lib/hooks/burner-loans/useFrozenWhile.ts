import { useRef } from "react";

/**
 * Returns `value` as it was when `frozen` turned on, until it turns off. The review dialog uses
 * this so the bounds it shows are the ones in the frozen batch, not live quotes.
 */
export function useFrozenWhile<T>(value: T, frozen: boolean): T {
  const held = useRef<{ value: T } | undefined>(undefined);
  if (!frozen) held.current = undefined;
  else if (!held.current) held.current = { value };
  return held.current ? held.current.value : value;
}

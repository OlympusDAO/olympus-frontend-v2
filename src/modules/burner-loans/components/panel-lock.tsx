import { createContext, useContext, useEffect } from "react";

/**
 * Lets a form hold the manage panel on its tab while its transaction dialog is open. Without it,
 * a full repay (or withdrawing all collateral) clears the position mid-sequence, the page falls
 * back to the Borrow tab, and the dialog unmounts before its remaining steps and success screen.
 */
export const PanelLockContext = createContext<(locked: boolean) => void>(() => {});

export function useLockPanelWhile(active: boolean) {
  const setLocked = useContext(PanelLockContext);
  useEffect(() => {
    if (!active) return;
    setLocked(true);
    return () => setLocked(false);
  }, [active, setLocked]);
}

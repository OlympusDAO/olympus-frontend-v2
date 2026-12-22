// Indexer labels for USDe that is leaving Mellow USDe+ but has not reached the
// treasury wallet yet: shares queued for redemption, then the fixed USDe claim,
// then the claimable USDe. The position is still held in Mellow at every stage.
const MUSDEP_REDEMPTION_LABELS = new Set([
  "musdep - pending redemption",
  "usde - mellow redemption claim",
  "usde - mellow claimable redemption",
]);

/** True for the Mellow USDe+ (MUSDep) shares and for each stage of redeeming them. */
export function isMusdepHolding(token: string): boolean {
  const name = token.toLowerCase();
  return name.endsWith("(musdep)") || MUSDEP_REDEMPTION_LABELS.has(name);
}

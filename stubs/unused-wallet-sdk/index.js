// Stands in for the SDKs of wallets this app does not offer (see `overrides` in
// pnpm-workspace.yaml). @wagmi/connectors imports every SDK it supports, so the
// names below must exist for the build to resolve, but nothing calls them.
//
// To offer one of these wallets in src/lib/wagmi-config.ts, delete its override.
function unavailable() {
  throw new Error(
    "This wallet's SDK is stubbed out. Remove its override in pnpm-workspace.yaml to enable it.",
  );
}

// @coinbase/wallet-sdk (v4, and v3 under the alias cbw-sdk)
export const createCoinbaseWalletSDK = unavailable;
export default unavailable;

// @gemini-wallet/core
export const GeminiWalletProvider = unavailable;

// porto
export const Porto = { create: unavailable };
export const RpcSchema = {};

// porto/internal
export const z = { encode: unavailable };

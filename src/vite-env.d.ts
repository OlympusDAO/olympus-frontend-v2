/// <reference types="vite/client" />

// The injected wallet provider. isMetaMask/isCoinbaseWallet are vendor flags.
interface Window {
  ethereum?: { isMetaMask?: boolean; isCoinbaseWallet?: boolean };
}

// Provided by scripts/vite-plugin-svg-component.ts.
declare module "*.svg?react" {
  const SvgIcon: import("react").FunctionComponent<import("react").ComponentProps<"svg">>;
  export default SvgIcon;
}

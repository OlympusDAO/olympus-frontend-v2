import react from "@vitejs/plugin-react-swc";
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import svgr from "vite-plugin-svgr";
import { defineConfig } from "vite";
import webfontDownload from "vite-plugin-webfont-dl";

// Every Vercel deployment except production (master) is preproduction and runs in testnet mode,
// so Sepolia is selectable there. An explicit VITE_TESTNET_MODE in the build env still wins.
if (process.env.VERCEL_ENV === "preview") process.env.VITE_TESTNET_MODE ??= "true";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    svgr(),
    webfontDownload([
      "https://fonts.googleapis.com/css2?family=Inter+Tight:ital,wght@0,100..900;1,100..900&display=swap",
    ]),
  ],
  resolve: {
    alias: [
      { find: "@", replacement: path.resolve(__dirname, "./src") },
      // lottie-react imports the full lottie-web player. Our animations only use
      // the canvas renderer and no expressions, so ship the light canvas build.
      {
        find: /^lottie-web$/,
        replacement: "lottie-web/build/player/lottie_light_canvas",
      },
    ],
  },
  build: {
    sourcemap: "hidden",
    outDir: "./dist",
    emptyOutDir: true,
    reportCompressedSize: true,
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
});

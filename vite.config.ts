import react from "@vitejs/plugin-react-swc";
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { svgComponent } from "./scripts/vite-plugin-svg-component";

export default defineConfig({
  plugins: [react(), tailwindcss(), svgComponent()],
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

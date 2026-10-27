import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import {viteSingleFile} from "vite-plugin-singlefile";

/* Build ra MỘT file dist/index.html chạy offline (asset GLB/PNG nhúng data-URI). */
export default defineConfig({
  plugins:[react(),viteSingleFile()],
  assetsInclude:["**/*.glb"],
  build:{assetsInlineLimit:100000000,chunkSizeWarningLimit:30000,target:"es2022"},
  test:{environment:"node", include:["src/**/*.test.js"]}
});

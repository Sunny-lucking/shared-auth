import path from "node:path";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

export default defineConfig({
  plugins: [vue()],
  build: {
    lib: {
      entry: path.resolve(__dirname, "src/vue/index.ts"),
      name: "PeigexingAuthVue",
      formats: ["es"],
      fileName: () => "vue.js"
    },
    rollupOptions: {
      external: ["vue", "pinia"],
      output: {
        assetFileNames: "vue.css"
      }
    },
    cssCodeSplit: false,
    emptyOutDir: false
  }
});

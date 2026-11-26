import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: "index.html",
        bitacora: "bitacora.html",
        investigaciones: "investigaciones.html",
      },
    },
  },
});

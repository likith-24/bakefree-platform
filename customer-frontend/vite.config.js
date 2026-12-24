import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // Customer login redirects and backend CORS expect the storefront here.
  server: {
    port: 5173,
    strictPort: true,
  },
  plugins: [react()],
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, host: true },
  worker: { format: "es" },
  // KaTeX + Framer Motion + React make a ~240 kB gzipped core; recharts is split out on demand.
  build: { chunkSizeWarningLimit: 1000 },
});

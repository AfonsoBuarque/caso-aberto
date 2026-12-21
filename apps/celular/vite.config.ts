import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const servidor = process.env.SERVIDOR_URL ?? "http://127.0.0.1:3000";

export default defineConfig({
  base: "/m/",
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5174,
    strictPort: true,
    proxy: { "/socket.io": { target: servidor, ws: true }, "/tv": "http://127.0.0.1:5173", "/midia": servidor, "/api": servidor },
  },
});

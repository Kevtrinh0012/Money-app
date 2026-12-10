import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Relative paths so the app works from any address, including github.io/<repo-name>/.
  base: "./",
  plugins: [react(), tailwindcss()],
});

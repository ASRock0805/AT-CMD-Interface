import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
/** Static project-site build under the repository subpath. */
export default defineConfig({
  base: "/AT-CMD-Interface/",
  plugins: [preact(), tailwindcss()],
});

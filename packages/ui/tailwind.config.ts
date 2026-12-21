// Purpose: Tailwind CSS configuration for @seeboard/ui consuming the @seeboard/tokens preset.
import type { Config } from "tailwindcss";
import preset from "@seeboard/tokens/tailwind-preset";

const config: Config = {
  presets: [preset],
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
};

export default config;

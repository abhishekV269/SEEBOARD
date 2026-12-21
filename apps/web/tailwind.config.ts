// Purpose: Tailwind CSS configuration for @seeboard/web consuming the @seeboard/tokens preset.
import type { Config } from "tailwindcss";
import preset from "@seeboard/tokens/tailwind-preset";

const config: Config = {
  presets: [preset],
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./features/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
};

export default config;

// Purpose: Transform Figma variable JSON files into CSS custom properties and a Tailwind preset via Style Dictionary.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import StyleDictionary from "style-dictionary";

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(__dirname, "dist");
mkdirSync(distDir, { recursive: true });

StyleDictionary.registerFormat({
  name: "seeboard/tailwind-preset",
  format: () => {
    return `// Purpose: Auto-generated Tailwind preset consuming SEEBOARD CSS custom properties.
const preset = {
  theme: {
    extend: {
      colors: {
        ground: "var(--sb-color-bg-ground)",
        surface: "var(--sb-color-bg-surface)",
        subtle: "var(--sb-color-bg-subtle)",
        glass: "var(--sb-color-bg-glass)",
        "glass-strong": "var(--sb-color-bg-glass-strong)",
        ink: {
          DEFAULT: "var(--sb-color-text-primary)",
          secondary: "var(--sb-color-text-secondary)",
          inverse: "var(--sb-color-text-inverse)",
        },
        border: {
          DEFAULT: "var(--sb-color-border-default)",
          strong: "var(--sb-color-border-strong)",
          glass: "var(--sb-color-border-glass)",
          grid: "var(--sb-color-border-grid)",
        },
        accent: {
          DEFAULT: "var(--sb-color-accent-primary)",
          hover: "var(--sb-color-accent-hover)",
          active: "var(--sb-color-accent-active)",
          subtle: "var(--sb-color-accent-subtle)",
          ink: "var(--sb-color-accent-text)",
        },
        danger: {
          DEFAULT: "var(--sb-color-status-danger-solid)",
          hover: "var(--sb-color-status-danger-hover)",
          active: "var(--sb-color-status-danger-active)",
          bg: "var(--sb-color-status-danger-bg)",
          fg: "var(--sb-color-status-danger-fg)",
        },
        focus: {
          ring: "var(--sb-color-focus-ring)",
        },
      },
      fontFamily: {
        sans: ["var(--sb-font-family-sans)"],
        wordmark: ["var(--sb-font-family-wordmark)"],
      },
      borderRadius: {
        control: "var(--sb-radius-control)",
        card: "var(--sb-radius-card)",
        pill: "var(--sb-radius-pill)",
      },
      minHeight: {
        touch: "var(--sb-size-touch-target)",
      },
      minWidth: {
        touch: "var(--sb-size-touch-target)",
      },
    },
  },
};

export default preset;
`;
  },
});

const lightSd = new StyleDictionary({
  source: [resolve(__dirname, "tokens/figma-variables.json")],
  platforms: {
    css: {
      transformGroup: "css",
      prefix: "sb",
      buildPath: `${distDir}/`,
      files: [
        {
          destination: "light.css",
          format: "css/variables",
          options: { selector: ":root" },
        },
      ],
    },
    tailwind: {
      transformGroup: "js",
      buildPath: `${distDir}/`,
      files: [
        {
          destination: "tailwind.preset.mjs",
          format: "seeboard/tailwind-preset",
        },
      ],
    },
  },
});

const darkSd = new StyleDictionary({
  source: [resolve(__dirname, "tokens/dark.json")],
  platforms: {
    css: {
      transformGroup: "css",
      prefix: "sb",
      buildPath: `${distDir}/`,
      files: [
        {
          destination: "dark.css",
          format: "css/variables",
          options: { selector: ".dark" },
        },
      ],
    },
  },
});

await lightSd.buildAllPlatforms();
await darkSd.buildAllPlatforms();

const lightCss = readFileSync(resolve(distDir, "light.css"), "utf8");
const darkCss = readFileSync(resolve(distDir, "dark.css"), "utf8");
writeFileSync(resolve(distDir, "tokens.css"), `${lightCss}\n${darkCss}`);

const presetDts = `// Purpose: TypeScript declaration for the generated Tailwind preset.
import type { Config } from "tailwindcss";
declare const preset: Partial<Config>;
export default preset;
`;
writeFileSync(resolve(distDir, "tailwind.preset.d.ts"), presetDts);

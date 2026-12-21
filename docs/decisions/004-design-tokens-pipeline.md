<!-- Purpose: Record how Figma design variables flow through Style Dictionary to Tailwind. -->
# 004: Design Tokens Pipeline (Figma -> Style Dictionary -> Tailwind)

- **Context:** Brand colors, 14px card radii, and 44px touch targets must stay consistent across Storybook and Next.js.
- **Options:** (1) Hardcode values in `tailwind.config.ts`, (2) Store Figma variable JSON and compile CSS vars + Tailwind preset via Style Dictionary.
- **Decision:** Use Style Dictionary in `@seeboard/tokens` to emit `tokens.css` (`:root` + `.dark`) and `tailwind.preset.mjs`.
- **Trade-offs:** Adds a build step before `ui` and `web`, but creates a single source of truth for Figma handoff and dark mode.

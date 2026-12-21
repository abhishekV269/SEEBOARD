<!-- Purpose: Record calm white-theme login redesign with arched Irish Grover wordmark and collapsible demo accounts. -->
# 013: Login Redesign — Collapsible Demo Accounts & Arched Display Wordmark

- **Context:** The original `/login` card displayed all five demo accounts permanently, creating visual noise and competing with primary credential sign-in.
- **Options:** (1) Keep expanded demo list on gray ground, (2) Add `@radix-ui/react-collapsible`, (3) Single-column white (`bg-surface`) layout with arched `Irish Grover` SVG `<textPath>` wordmark and native `<button aria-expanded aria-controls>` dropdown.
- **Decision:** Build `WordmarkHeader` (with `.sr-only` text inside `<h1>` + `aria-hidden` SVG `<textPath>` arch) and `DemoAccountsDropdown` in `@seeboard/ui` using zero new libraries, load `Irish_Grover` via `next/font/google` (`text-accent-ink`), keep demo accounts collapsed by default, and preserve `loginAction` and `callbackUrl` behavior.
- **Trade-offs:** Keeps `@seeboard/ui` dependency-free and contrast-safe in both white light mode and `.dark` mode, at the cost of one extra click/Enter to reveal demo shortcuts.

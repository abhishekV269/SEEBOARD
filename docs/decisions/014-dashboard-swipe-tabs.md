<!-- Purpose: Record dashboard sideways-swipe tab carousel, glassmorphism tokens, and Irish Grover sidebar layout. -->
# 014: Dashboard Sideways Swipe Tabs & Frosted Glass Layout

- **Context:** Stacking Ticket Volume Trend, Agent SLA Performance, and Recent Tickets vertically pushed lower sections and sidebar user/sign-out controls below the initial viewport fold.
- **Options:** (1) Keep stacked scroll layout, (2) Add external carousel library, (3) Build a dependency-free `SwipeTabs` component in `@seeboard/ui` with floating glass pill bar, CSS horizontal track, pointer swipe, and `inert` inactive panels.
- **Decision:** Add `SwipeTabs` in `@seeboard/ui` with `fixedFrame` desktop layout (`lg:h-[calc(100dvh-64px-2rem)]`) pinning the floating pill navbar at bottom-center across Slide 0 (`2×2` Bento KPIs) and Slides 1–3 (`Ticket Volume`, `Agent SLA`, `Recent Tickets`), where each section card shares a fixed height and scrolls excess table rows internally (`tabIndex={0}` + `role="region"` + sticky `<thead>`).
- **Trade-offs:** Keeps viewport scroll zero and the pill bar position identical across Admin, Manager, and Viewer roles, while scrollable card bodies require explicit `tabIndex={0}` for keyboard/WCAG 2.2 AA compliance.

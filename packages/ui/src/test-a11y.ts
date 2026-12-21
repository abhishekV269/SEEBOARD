// Purpose: Shared axe-core accessibility helper for jsdom unit tests (color-contrast runs in Playwright Chromium).
import axe from "axe-core";
import { expect } from "vitest";

export async function expectNoA11yViolations(container: HTMLElement): Promise<void> {
  const results = await axe.run(container, {
    rules: {
      // jsdom lacks HTMLCanvasElement.getContext; full color-contrast runs in Playwright E2E.
      "color-contrast": { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

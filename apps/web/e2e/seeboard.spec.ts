// Purpose: End-to-end Playwright flows covering auth, RBAC, tenancy isolation, URL filters, dark mode, EN/HI i18n, collapsible login demo accounts, layout overflow, and WCAG 2.2 AA axe-core checks.
import { expect, test, type Page } from "@playwright/test";

const axePath = require.resolve("axe-core");

async function expectNoAxeViolations(page: Page, contextLabel: string) {
  await page.addScriptTag({ path: axePath });
  const results = await page.evaluate(async () => {
    const axeGlobal = (window as unknown as {
      axe: { run: (ctx: Document, opts?: object) => Promise<{ violations: Array<{ id: string; impact?: string; description: string }> }> };
    }).axe;
    return axeGlobal.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
  });

  expect(
    results.violations,
    `Expected 0 WCAG 2.2 AA axe violations on ${contextLabel}, found: ${JSON.stringify(results.violations)}`,
  ).toEqual([]);
}

async function expectNoHorizontalOverflow(page: Page, contextLabel: string) {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    overflow.scrollWidth,
    `Expected no horizontal overflow on ${contextLabel} (${overflow.scrollWidth} > ${overflow.clientWidth})`,
  ).toBeLessThanOrEqual(overflow.clientWidth);
}

async function signInAsDemo(page: Page, email: string) {
  await page.goto("/login");
  await page.getByRole("button", { name: /Demo accounts/i }).click();
  await page.getByRole("button", { name: new RegExp(email, "i") }).click();
}

test.describe("SEEBOARD End-to-End & Accessibility", () => {
  test("login page is WCAG 2.2 AA clean, blocks unauthenticated access, and supports collapsible demo accounts across themes and languages", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/acme-support/dashboard");
    await expect(page).toHaveURL(/\/login/);

    await expect(page.getByRole("heading", { level: 1, name: "SEEBOARD" })).toBeVisible();
    await expect(page.getByText("Multi-tenant Support Analytics Workspace")).toBeVisible();

    const trigger = page.getByRole("button", { name: /Demo accounts/i });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expectNoAxeViolations(page, "login page (light, collapsed)");
    await expectNoHorizontalOverflow(page, "login page (en, collapsed, 1280px)");

    // Keyboard toggle via Enter and Escape focus return
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("button", { name: /manager@acme\.demo/i })).toBeVisible();
    await expectNoAxeViolations(page, "login page (light, expanded)");
    await expectNoHorizontalOverflow(page, "login page (en, expanded, 1280px)");

    await page.keyboard.press("Escape");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();

    // Space key re-opens and 390px mobile viewport stays overflow-free
    await page.keyboard.press("Space");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoHorizontalOverflow(page, "login page (en, expanded, 390px)");

    // Hindi login page (collapsed + expanded) at 390px and 1280px + axe-core
    await page.getByRole("button", { name: "हिन्दी — Switch interface language" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.getByRole("heading", { level: 1, name: "SEEBOARD" })).toBeVisible();
    await expect(page.getByText("मल्टी-टेनेंट सपोर्ट एनालिटिक्स वर्कस्पेस")).toBeVisible();
    await expect(page).toHaveTitle(/SEEBOARD/);
    await expectNoHorizontalOverflow(page, "login page (hi, expanded, 390px)");
    await expectNoAxeViolations(page, "login page (hi, expanded)");

    await page.setViewportSize({ width: 1280, height: 800 });
    await expectNoHorizontalOverflow(page, "login page (hi, expanded, 1280px)");
    await page.getByRole("button", { name: /डेमो खाते/i }).focus();
    await page.keyboard.press("Escape");
    await expectNoAxeViolations(page, "login page (hi, collapsed)");

    // Dark mode login page (collapsed + expanded) axe-core check
    await page.getByRole("button", { name: "English — इंटरफ़ेस की भाषा बदलें" }).click();
    await page.context().addCookies([
      { name: "sb_theme", value: "dark", url: "http://127.0.0.1:3000" },
    ]);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expectNoAxeViolations(page, "login page (dark, collapsed)");
    await page.getByRole("button", { name: /Demo accounts/i }).click();
    await expectNoAxeViolations(page, "login page (dark, expanded)");

    // Selecting a demo account fills email/password, announces politely, and submits sign-in
    await page.evaluate(() => {
      sessionStorage.removeItem("__filledLogin");
      const form = document.querySelector("form");
      if (!form) return;
      form.addEventListener(
        "submit",
        () => {
          const emailEl = document.getElementById("email") as HTMLInputElement | null;
          const passwordEl = document.getElementById("password") as HTMLInputElement | null;
          const liveEl = document.querySelector('[aria-live="polite"]');
          sessionStorage.setItem(
            "__filledLogin",
            JSON.stringify({
              email: emailEl?.value ?? null,
              password: passwordEl?.value ?? null,
              live: liveEl?.textContent ?? null,
            }),
          );
        },
        { capture: true, once: true },
      );
    });
    await page.getByRole("button", { name: /manager@acme\.demo/i }).click();
    await expect(page).toHaveURL(/\/acme-support\/dashboard/);
    const filledRaw = await page.evaluate(() => sessionStorage.getItem("__filledLogin"));
    expect(filledRaw ? JSON.parse(filledRaw) : null).toEqual({
      email: "manager@acme.demo",
      password: "seeboard-demo",
      live: "Filled with manager@acme.demo",
    });

    expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join(" | ")}`).toEqual([]);
    expect(pageErrors, `Unexpected uncaught page errors: ${pageErrors.join(" | ")}`).toEqual([]);
  });

  test("enforces tenant isolation and Manager RBAC while supporting chart-table toggle, dark mode, and i18n", async ({
    page,
  }) => {
    await signInAsDemo(page, "manager@acme.demo");
    await expect(page).toHaveURL(/\/acme-support\/dashboard/);
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
    await expect(page.getByText("Tickets Received")).toBeVisible();
    await expect(page.getByRole("tab", { name: "Ticket Volume" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    const tablist = page.getByRole("tablist", { name: "Dashboard sections" });
    const overviewBox = await tablist.boundingBox();
    expect(overviewBox).not.toBeNull();
    const fitsWithoutScroll = await page.evaluate(
      () => document.documentElement.scrollHeight <= window.innerHeight,
    );
    expect(fitsWithoutScroll).toBe(true);
    await expectNoAxeViolations(page, "manager dashboard (overview)");

    // Clicking Ticket Volume slides sideways from 2x2 Bento KPIs into Ticket Volume Trend
    await page.getByRole("tab", { name: "Ticket Volume" }).click();
    await page.waitForTimeout(360);
    await expect(page.getByRole("tab", { name: "Ticket Volume" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await expect(page.getByRole("heading", { name: "Ticket Volume Trend" })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight),
    ).toBe(true);
    expect(Math.abs(((await tablist.boundingBox())?.y ?? -1) - overviewBox!.y)).toBeLessThanOrEqual(
      2,
    );
    await expectNoAxeViolations(page, "manager dashboard (light chart)");

    // Switch chart to accessible semantic table; scroll stays inside the card, navbar stays fixed
    await page.getByRole("button", { name: "View as table" }).click();
    await expect(page.getByRole("table", { name: "Daily ticket volume data table" })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight),
    ).toBe(true);
    expect(Math.abs(((await tablist.boundingBox())?.y ?? -1) - overviewBox!.y)).toBeLessThanOrEqual(
      2,
    );
    await expectNoAxeViolations(page, "manager dashboard (table view)");

    // Sideways swipe tabs switch between Ticket Volume, Agent SLA, Recent Tickets, and back to Overview
    await page.getByRole("tab", { name: "Agent SLA" }).click();
    await page.waitForTimeout(360);
    await expect(page.getByRole("heading", { name: "Agent SLA Performance" })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight),
    ).toBe(true);
    expect(Math.abs(((await tablist.boundingBox())?.y ?? -1) - overviewBox!.y)).toBeLessThanOrEqual(
      2,
    );
    await expectNoAxeViolations(page, "manager dashboard (agent sla tab)");

    await page.getByRole("tab", { name: "Recent Tickets" }).click();
    await page.waitForTimeout(360);
    await expect(page.getByRole("heading", { name: "Recent Tickets" })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight),
    ).toBe(true);
    expect(Math.abs(((await tablist.boundingBox())?.y ?? -1) - overviewBox!.y)).toBeLessThanOrEqual(
      2,
    );
    await expectNoAxeViolations(page, "manager dashboard (recent tickets tab)");

    await page.getByRole("tab", { name: "Recent Tickets" }).focus();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("tab", { name: "Agent SLA" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await page.getByRole("button", { name: /Overview/ }).click();
    await expect(page.getByRole("tab", { name: "Agent SLA" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    await expect(page.getByText("Tickets Received")).toBeVisible();

    // Toggle dark mode + Hindi i18n and verify zero contrast violations in dark mode
    await page.getByRole("button", { name: /Toggle color theme/ }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expectNoAxeViolations(page, "manager dashboard (dark mode)");

    await page.getByRole("button", { name: "हिन्दी — Switch interface language" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.getByRole("heading", { level: 1, name: "डैशबोर्ड" })).toBeVisible();
    await page.getByRole("button", { name: "English — इंटरफ़ेस की भाषा बदलें" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.getByRole("button", { name: /Toggle color theme/ }).click();

    // Cross-tenant URL tampering redirects back to Acme Support
    await page.goto("/velox-pay/dashboard");
    await expect(page).toHaveURL(/\/acme-support\/dashboard/);

    // Manager is blocked from Admin-only user settings
    await page.goto("/acme-support/settings/users");
    await expect(page).toHaveURL(/\/acme-support\/dashboard\?error=forbidden/);
  });

  test("tickets URL filters persist across reload and pass axe-core", async ({ page }) => {
    await signInAsDemo(page, "viewer@acme.demo");
    await expect(page).toHaveURL(/\/acme-support\/dashboard/);
    await page.getByRole("tab", { name: "Agent SLA" }).click();
    await page.waitForTimeout(360);
    await expect(
      page.getByText("Individual agent SLA metrics are visible to Managers and Admins only."),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight),
    ).toBe(true);

    await page.getByRole("link", { name: "Tickets", exact: true }).click();
    await expect(page).toHaveURL(/\/acme-support\/tickets/);

    await page.getByLabel("Status").selectOption("reopened");
    await expect(page).toHaveURL(/status=reopened/);
    await page.reload();
    await expect(page.getByLabel("Status")).toHaveValue("reopened");
    await expectNoAxeViolations(page, "tickets table");
  });

  test("Admin can manage workspace users and open/dismiss accessible modal", async ({ page }) => {
    await signInAsDemo(page, "admin@acme.demo");
    await expect(page).toHaveURL(/\/acme-support\/dashboard/);
    await page.getByRole("link", { name: "Settings" }).click();
    await expect(page).toHaveURL(/\/acme-support\/settings\/users/);
    await expectNoAxeViolations(page, "admin user settings");

    await page.getByRole("button", { name: "Invite user" }).click();
    await expect(page.getByRole("dialog", { name: "Invite workspace user" })).toBeVisible();
    await expectNoAxeViolations(page, "invite user modal");

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Invite workspace user" })).toBeHidden();
  });

  test("Hindi locale persists via cookie, passes axe-core, has zero console/hydration errors, and avoids overflow at 1280px and 390px", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    // Switch to Hindi on login page and verify persistence + axe + desktop/mobile overflow
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/login");
    await page.getByRole("button", { name: "हिन्दी — Switch interface language" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(
      page.getByRole("heading", { level: 1, name: "SEEBOARD" }),
    ).toBeVisible();
    await expect(
      page.getByText("मल्टी-टेनेंट सपोर्ट एनालिटिक्स वर्कस्पेस"),
    ).toBeVisible();

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(
      page.getByText("मल्टी-टेनेंट सपोर्ट एनालिटिक्स वर्कस्पेस"),
    ).toBeVisible();
    await expectNoAxeViolations(page, "login page (hi)");
    await expectNoHorizontalOverflow(page, "login page (hi, 1280px)");

    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoHorizontalOverflow(page, "login page (hi, 390px)");

    // Sign in as Admin under persisted Hindi locale
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByLabel("ऑफ़िस ईमेल").fill("admin@acme.demo");
    await page.getByLabel("पासवर्ड").fill("seeboard-demo");
    await page.getByRole("button", { name: "साइन इन करें" }).click();

    await expect(page).toHaveURL(/\/acme-support\/dashboard/);
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.getByRole("heading", { level: 1, name: "डैशबोर्ड" })).toBeVisible();
    await page.getByRole("tab", { name: "एजेंट SLA" }).click();
    await expect(page.getByRole("heading", { name: "एजेंट SLA प्रदर्शन" })).toBeVisible();
    await page.getByRole("tab", { name: "टिकट संख्या" }).click();

    // Reload dashboard to confirm SSR <html lang="hi"> persistence without mismatch
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.getByRole("heading", { level: 1, name: "डैशबोर्ड" })).toBeVisible();
    await expectNoAxeViolations(page, "dashboard overview (hi)");
    await page.getByRole("tab", { name: "टिकट संख्या" }).click();
    await expectNoAxeViolations(page, "dashboard chart (hi)");
    await page.getByRole("button", { name: "टेबल के रूप में देखें" }).click();
    await expect(
      page.getByRole("table", { name: "रोज़ाना टिकट संख्या की डेटा टेबल" }),
    ).toBeVisible();
    await expectNoAxeViolations(page, "dashboard table (hi)");
    await expectNoHorizontalOverflow(page, "dashboard (hi, 1280px)");

    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoHorizontalOverflow(page, "dashboard (hi, 390px)");

    // Navigate to Tickets in Hindi
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole("link", { name: "टिकट", exact: true }).click();
    await expect(page).toHaveURL(/\/acme-support\/tickets/);
    await expect(page.getByRole("heading", { level: 1, name: "टिकट" })).toBeVisible();
    await expectNoAxeViolations(page, "tickets page (hi)");
    await expectNoHorizontalOverflow(page, "tickets page (hi, 1280px)");

    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoHorizontalOverflow(page, "tickets page (hi, 390px)");

    // Navigate to Settings/Users in Hindi
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole("link", { name: "सेटिंग्स" }).click();
    await expect(page).toHaveURL(/\/acme-support\/settings\/users/);
    await expect(page.getByRole("heading", { level: 1, name: "यूज़र सेटिंग्स" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /सदस्य/ })).toBeVisible();
    await expectNoAxeViolations(page, "settings/users page (hi)");
    await expectNoHorizontalOverflow(page, "settings/users page (hi, 1280px)");

    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoHorizontalOverflow(page, "settings/users page (hi, 390px)");

    expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join(" | ")}`).toEqual([]);
    expect(pageErrors, `Unexpected uncaught page errors: ${pageErrors.join(" | ")}`).toEqual([]);
  });
});

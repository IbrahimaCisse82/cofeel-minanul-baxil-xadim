import type { Page } from "@playwright/test";

export const DEMO_ROLES = [
  "super_admin",
  "admin",
  "dieuwrigne_universelle",
  "dieuwrigne_dynamique",
  "dieuwrigne_pilote",
  "dieuwrigne_polyvant",
  "dieuwrigne",
  "taloube",
] as const;

export type DemoRole = (typeof DEMO_ROLES)[number];

/** Enters demo mode for a role using stable test ids (i18n-proof). */
export async function enterDemoAs(page: Page, role: DemoRole) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByTestId("login-page").waitFor({ timeout: 20000 });
  await page.getByTestId(`demo-btn-${role}`).click();
  await page.getByTestId("app-shell").waitFor({ timeout: 20000 });
  await page.getByTestId("demo-banner").waitFor({ timeout: 20000 });
}

/** Enters demo mode via the public share link. */
export async function enterDemoByLink(page: Page, role: DemoRole) {
  await page.goto(`/?demo=true&role=${role}`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("app-shell").waitFor({ timeout: 20000 });
}

export async function gotoTab(page: Page, tab: "home" | "events" | "validate" | "reports" | "more") {
  await page.getByTestId(`nav-${tab}`).click();
  await page.waitForTimeout(400);
}

/** Fails the test if the console produced React/runtime errors. */
export function collectConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  page.on("pageerror", (err) => errors.push(String(err)));
  return errors;
}

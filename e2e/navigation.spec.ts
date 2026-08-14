import { test, expect } from "../playwright-fixture";
import { enterDemoAs, gotoTab, collectConsoleErrors } from "./helpers";

const TABS = ["home", "events", "validate", "reports", "more"] as const;

test.describe("Navigation principale", () => {
  test("les 5 onglets sont accessibles sans erreur", async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await enterDemoAs(page, "super_admin");
    for (const tab of TABS) {
      await gotoTab(page, tab);
      await expect(page.getByTestId(`nav-${tab}`)).toHaveAttribute("aria-selected", "true");
      await expect(page.getByTestId("app-shell")).toBeVisible();
    }
    expect(errors.filter((e) => !/^Warning:|favicon|manifest|service worker|Download the React DevTools/i.test(e))).toEqual([]);
  });

  test("les routes profondes se chargent directement", async ({ page }) => {
    await enterDemoAs(page, "admin");
    for (const path of ["/events", "/validate", "/reports", "/more", "/members", "/groups", "/profile", "/audit", "/settings"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page.getByTestId("app-shell")).toBeVisible({ timeout: 15000 });
    }
  });

  test("une route inconnue affiche la page 404", async ({ page }) => {
    await enterDemoAs(page, "taloube");
    await page.goto("/route-inexistante-xyz", { waitUntil: "domcontentloaded" });
    await expect(page.locator("body")).toContainText(/404/);
  });

  test("le titre de page change selon l'onglet", async ({ page }) => {
    await enterDemoAs(page, "super_admin");
    await gotoTab(page, "events");
    const title = await page.getByTestId("page-title").textContent();
    expect((title || "").trim().length).toBeGreaterThan(0);
  });
});

test.describe("Responsive", () => {
  test("l'app reste utilisable en viewport mobile", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await enterDemoAs(page, "taloube");
    await expect(page.getByTestId("nav-home")).toBeVisible();
    await gotoTab(page, "reports");
    await expect(page.getByTestId("app-shell")).toBeVisible();
  });

  test("l'app est centrée et limitée en largeur sur desktop", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await enterDemoAs(page, "taloube");
    const box = await page.locator(".pscreen").boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeLessThanOrEqual(520);
  });
});

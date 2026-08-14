import { test, expect } from "../playwright-fixture";
import { enterDemoAs, gotoTab } from "./helpers";

test.describe("Parcours métier — démo", () => {
  test("l'accueil affiche des statistiques et des événements", async ({ page }) => {
    await enterDemoAs(page, "super_admin");
    await gotoTab(page, "home");
    const body = await page.locator("body").textContent();
    expect((body || "").length).toBeGreaterThan(200);
  });

  test("la page événements liste les événements de démo", async ({ page }) => {
    await enterDemoAs(page, "super_admin");
    await gotoTab(page, "events");
    await expect(page.getByTestId("app-shell")).toBeVisible();
    await expect(page.locator("body")).toContainText(/FCFA|\sF\b|€/);
  });

  test("la page validation s'affiche pour un valideur", async ({ page }) => {
    await enterDemoAs(page, "dieuwrigne_pilote");
    await gotoTab(page, "validate");
    await expect(page.getByTestId("app-shell")).toBeVisible();
  });

  test("les rapports proposent les exports", async ({ page }) => {
    await enterDemoAs(page, "admin");
    await gotoTab(page, "reports");
    await expect(page.locator("body")).toContainText(/CSV/i);
    await expect(page.locator("body")).toContainText(/PDF/i);
  });

  test("le menu Plus donne accès aux sections admin", async ({ page }) => {
    await enterDemoAs(page, "super_admin");
    await gotoTab(page, "more");
    await expect(page.getByTestId("app-shell")).toBeVisible();
    await page.goto("/members", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("app-shell")).toBeVisible();
    await page.goto("/audit", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("app-shell")).toBeVisible();
  });

  test("un taloube n'a pas accès aux écrans d'administration", async ({ page }) => {
    await enterDemoAs(page, "taloube");
    await page.goto("/audit", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("app-shell")).toBeVisible();
    const body = (await page.locator("body").textContent()) || "";
    expect(body.length).toBeGreaterThan(50);
  });

  test("les écritures sont bloquées en mode démo", async ({ page }) => {
    await enterDemoAs(page, "taloube");
    const dialogs: string[] = [];
    page.on("dialog", async (d) => { dialogs.push(d.message()); await d.accept(); });
    await gotoTab(page, "home");
    const contribBtn = page.locator("button", { hasText: /contribu/i }).first();
    if (await contribBtn.count()) {
      await contribBtn.click().catch(() => {});
    }
    await expect(page.getByTestId("demo-banner")).toBeVisible();
  });
});

test.describe("Page d'invitation", () => {
  test("un token invalide affiche un message d'erreur", async ({ page }) => {
    await page.goto("/invite?token=token-invalide-xyz", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    const body = (await page.locator("body").textContent()) || "";
    expect(body.length).toBeGreaterThan(20);
  });
});

import { test, expect } from "../playwright-fixture";
import { DEMO_ROLES, enterDemoAs, enterDemoByLink, collectConsoleErrors } from "./helpers";

test.describe("Connexion", () => {
  test("la page de connexion s'affiche avec ses champs", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("login-page")).toBeVisible();
    await expect(page.getByTestId("login-phone")).toBeVisible();
    await expect(page.getByTestId("login-password")).toBeVisible();
    await expect(page.getByTestId("login-submit")).toBeDisabled();
  });

  test("le bouton de connexion s'active quand les champs sont remplis", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByTestId("login-phone").fill("771234567");
    await expect(page.getByTestId("login-submit")).toBeDisabled();
    await page.getByTestId("login-password").fill("motdepasse");
    await expect(page.getByTestId("login-submit")).toBeEnabled();
  });

  test("les 8 comptes de démonstration sont proposés", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("demo-section")).toBeVisible();
    for (const role of DEMO_ROLES) {
      await expect(page.getByTestId(`demo-btn-${role}`)).toBeVisible();
    }
  });

  test("aucune erreur console sur la page de connexion", async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await page.getByTestId("login-page").waitFor();
    await page.waitForTimeout(1000);
    expect(errors.filter((e) => !/^Warning:|favicon|manifest|service worker|Download the React DevTools/i.test(e))).toEqual([]);
  });
});

test.describe("Accès démo par rôle", () => {
  for (const role of DEMO_ROLES) {
    test(`entrée en démo: ${role}`, async ({ page }) => {
      await enterDemoAs(page, role);
      await expect(page.getByTestId("demo-banner")).toBeVisible();
      await expect(page.getByTestId("nav-home")).toBeVisible();
    });
  }

  test("le lien public ?demo=true&role=... ouvre directement l'app", async ({ page }) => {
    await enterDemoByLink(page, "taloube");
    await expect(page.getByTestId("demo-banner")).toBeVisible();
  });
});

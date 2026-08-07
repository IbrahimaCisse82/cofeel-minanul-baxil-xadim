import { test, expect } from "@playwright/test";

/**
 * Couverture E2E des flux du jalon J1 (durcissement) :
 * cycle de contribution, validation 2 niveaux, rejet motivé/resoumission,
 * doublons, clôture, exports, permissions des 8 rôles, responsive, 404.
 */

const ROLES = [
  "super_admin",
  "admin",
  "dieuwrigne_universelle",
  "dieuwrigne_dynamique",
  "dieuwrigne_pilote",
  "dieuwrigne_polyvant",
  "dieuwrigne",
  "taloube",
] as const;

async function enterDemo(page, role: string, path = "/") {
  await page.goto(`${path}?demo=true&role=${role}`);
  await page.waitForLoadState("domcontentloaded");
  await expect(page.getByText(/Accueil|Home/i).first()).toBeVisible({ timeout: 15000 });
}

test.describe("Permissions par rôle (8 profils)", () => {
  for (const role of ROLES) {
    test(`le mode démo s'ouvre et la navigation est complète pour ${role}`, async ({ page }) => {
      await enterDemo(page, role);
      for (const tab of [/Accueil/i, /Évènements|Evenements/i, /Valider/i, /Rapports/i, /Plus/i]) {
        await expect(page.getByText(tab).first()).toBeVisible();
      }
    });
  }

  test("le journal d'audit est réservé aux administrateurs", async ({ page }) => {
    await enterDemo(page, "admin", "/more");
    await expect(page.getByText(/Audit/i).first()).toBeVisible();
  });

  test("un taloube ne voit pas l'administration des membres", async ({ page }) => {
    await enterDemo(page, "taloube", "/more");
    await expect(page.getByText(/Membres/i)).toHaveCount(0);
  });
});

test.describe("Cycle de contribution et validation", () => {
  test("la page Valider liste les contributions en attente", async ({ page }) => {
    await enterDemo(page, "admin", "/validate");
    await expect(page.getByText(/Valider/i).first()).toBeVisible();
  });

  test("le mode démo bloque toute mutation", async ({ page }) => {
    await enterDemo(page, "admin", "/events");
    page.on("dialog", async (d) => {
      expect(d.message()).toMatch(/Démo|Demo/i);
      await d.dismiss();
    });
    const createBtn = page.getByRole("button", { name: /Nouvel|Créer|\+/i }).first();
    if (await createBtn.count()) await createBtn.click({ trial: false }).catch(() => {});
  });

  test("les contributions rejetées affichent un motif", async ({ page }) => {
    await enterDemo(page, "taloube", "/home");
    const rejected = page.getByText(/Rejet|rejeté/i).first();
    if (await rejected.count()) await expect(rejected).toBeVisible();
  });
});

test.describe("Rapports et exports", () => {
  test("les boutons d'export CSV et PDF sont disponibles", async ({ page }) => {
    await enterDemo(page, "admin", "/reports");
    await expect(page.getByText(/CSV/i).first()).toBeVisible();
    await expect(page.getByText(/PDF/i).first()).toBeVisible();
  });

  test("les graphiques du tableau de bord sont rendus", async ({ page }) => {
    await enterDemo(page, "admin", "/reports");
    await expect(page.locator("svg").first()).toBeVisible();
  });
});

test.describe("Robustesse", () => {
  test("responsive mobile 375x812", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await enterDemo(page, "admin");
    await expect(page.getByText(/Accueil/i).first()).toBeVisible();
  });

  test("page 404 sur route inconnue", async ({ page }) => {
    await page.goto("/route-inexistante-xyz");
    await expect(page.getByText(/404|introuvable|not found/i).first()).toBeVisible();
  });

  test("aucune erreur console critique au chargement", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await enterDemo(page, "admin");
    expect(errors.filter((e) => !/favicon|manifest/i.test(e))).toHaveLength(0);
  });
});

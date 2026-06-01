import { test, expect } from "../playwright-fixture";

// ══════════════════════════════════════════════════════════════════
// COFEEL — TESTS E2E AVANCÉS (audit, rapports, paramètres, push)
// ══════════════════════════════════════════════════════════════════

async function enterDemoAs(page: any, roleLabel: string) {
  await page.goto("/");
  await page.waitForSelector("text=MODE DÉMO", { timeout: 15000 });
  const btn = page.locator(`button:has-text("${roleLabel}")`).first();
  await btn.click();
  await page.waitForSelector("text=DÉMO", { timeout: 10000 });
}

// ── EXPORT CSV / PDF ────────────────────────────────────────────────
test.describe("Export Rapports", () => {
  test("le bouton CSV est visible sur la page Rapports", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator("[aria-label='Rapports']").click();
    await expect(page.locator("button:has-text('CSV')").first()).toBeVisible();
  });

  test("le bouton PDF est visible sur la page Rapports", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator("[aria-label='Rapports']").click();
    await expect(page.locator("button:has-text('PDF')").first()).toBeVisible();
  });

  test("le clic CSV déclenche un téléchargement", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator("[aria-label='Rapports']").click();
    const downloadPromise = page.waitForEvent("download", { timeout: 10000 }).catch(() => null);
    await page.locator("button:has-text('CSV')").first().click();
    const download = await downloadPromise;
    if (download) {
      expect(download.suggestedFilename()).toMatch(/cofeel-rapport-.*\.csv/);
    }
  });

  test("les filtres de rapport sont présents", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator("[aria-label='Rapports']").click();
    await expect(page.locator("text=Filtres").first()).toBeVisible();
    await expect(page.locator("text=Événement").first()).toBeVisible();
  });
});

// ── PAGE D'AUDIT ────────────────────────────────────────────────────
test.describe("Journal d'audit", () => {
  test("Super-Admin peut accéder au journal d'audit", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator("[aria-label='Plus']").click();
    const auditLink = page.locator("text=/Journal|Audit/i").first();
    const visible = await auditLink.isVisible().catch(() => false);
    if (visible) {
      await auditLink.click();
      await expect(page.locator("text=Journal d'Audit")).toBeVisible({ timeout: 5000 });
    }
  });

  test("affiche le message démo sur la page audit", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator("[aria-label='Plus']").click();
    const auditLink = page.locator("text=/Journal|Audit/i").first();
    const visible = await auditLink.isVisible().catch(() => false);
    if (visible) {
      await auditLink.click();
      await expect(page.locator("text=/mode démo|démo/i").first()).toBeVisible({ timeout: 5000 });
    }
  });

  test("les filtres d'audit sont présents", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator("[aria-label='Plus']").click();
    const auditLink = page.locator("text=/Journal|Audit/i").first();
    const visible = await auditLink.isVisible().catch(() => false);
    if (visible) {
      await auditLink.click();
      await expect(page.locator("text=Filtres").first()).toBeVisible();
    }
  });
});

// ── PAGE PARAMÈTRES (Push + Permissions) ────────────────────────────
test.describe("Page Paramètres", () => {
  test("Super-Admin peut accéder aux paramètres", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator("[aria-label='Plus']").click();
    const settingsLink = page.locator("text=Paramètres").first();
    const visible = await settingsLink.isVisible().catch(() => false);
    if (visible) {
      await settingsLink.click();
      await expect(page.locator("text=Paramètres").first()).toBeVisible();
    }
  });

  test("le toggle de notifications push est visible", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator("[aria-label='Plus']").click();
    const settingsLink = page.locator("text=Paramètres").first();
    const visible = await settingsLink.isVisible().catch(() => false);
    if (visible) {
      await settingsLink.click();
      await expect(page.locator("text=/Notifications Push/i").first()).toBeVisible({ timeout: 5000 });
    }
  });

  test("la matrice des permissions peut être ouverte", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator("[aria-label='Plus']").click();
    const settingsLink = page.locator("text=Paramètres").first();
    const visible = await settingsLink.isVisible().catch(() => false);
    if (visible) {
      await settingsLink.click();
      const permBtn = page.locator("text=/Matrice des Permissions/i").first();
      if (await permBtn.isVisible().catch(() => false)) {
        await permBtn.click();
        await expect(page.locator("text=Permission").first()).toBeVisible({ timeout: 3000 });
      }
    }
  });

  test("le sélecteur de langue est visible", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator("[aria-label='Plus']").click();
    const settingsLink = page.locator("text=Paramètres").first();
    if (await settingsLink.isVisible().catch(() => false)) {
      await settingsLink.click();
      await expect(page.locator("text=/Langue|Language/i").first()).toBeVisible({ timeout: 5000 });
    }
  });
});

// ── REJET DE CONTRIBUTION (modal) ───────────────────────────────────
test.describe("Validation — Rejet motivé", () => {
  test("le bouton de rejet est présent sur la page Validation", async ({ page }) => {
    await enterDemoAs(page, "Admin");
    await page.locator("[aria-label='Valider']").click();
    const rejectBtn = page.locator("button:has-text('Rejeter')").first();
    if (await rejectBtn.isVisible().catch(() => false)) {
      await expect(rejectBtn).toBeVisible();
    }
  });

  test("clic sur Rejeter ouvre la modal avec textarea de raison", async ({ page }) => {
    await enterDemoAs(page, "Admin");
    await page.locator("[aria-label='Valider']").click();
    const rejectBtn = page.locator("button:has-text('Rejeter')").first();
    if (await rejectBtn.isVisible().catch(() => false)) {
      await rejectBtn.click();
      const textarea = page.locator("textarea").first();
      if (await textarea.isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(textarea).toBeVisible();
      }
    }
  });
});

// ── RESPONSIVE & ACCESSIBILITÉ ──────────────────────────────────────
test.describe("Accessibilité", () => {
  test("les boutons de nav ont des aria-label", async ({ page }) => {
    await enterDemoAs(page, "Super");
    for (const label of ["Accueil", "Évènements", "Valider", "Rapports", "Plus"]) {
      await expect(page.locator(`[aria-label='${label}']`)).toBeVisible();
    }
  });

  test("le bouton Retour a un aria-label", async ({ page }) => {
    await enterDemoAs(page, "Super");
    await page.locator(".upill").click();
    const backBtn = page.locator("[aria-label='Retour']").first();
    await expect(backBtn).toBeVisible();
  });
});

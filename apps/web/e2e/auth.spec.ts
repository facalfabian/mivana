import { test, expect } from '@playwright/test';

const hasStack = !!process.env.E2E_SUPABASE_READY;

test.describe('Öffentliche Seiten', () => {
  test('Startseite zeigt Anmelde- und Registrierungslinks', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: /anmelden|registrieren/i }).first()).toBeVisible();
  });

  test('Login-Seite rendert das Formular', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByLabel(/e-?mail/i)).toBeVisible();
    await expect(page.getByLabel(/passwort/i)).toBeVisible();
  });
});

test.describe('Authentifizierte Flows', () => {
  test.skip(!hasStack, 'Benötigt laufendes Supabase (E2E_SUPABASE_READY).');

  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/e-?mail/i).fill(process.env.E2E_EMAIL ?? 'demo@example.com');
    await page.getByLabel(/passwort/i).fill(process.env.E2E_PASSWORD ?? 'demo-passwort');
    await page.getByRole('button', { name: /anmelden/i }).click();
    await page.waitForURL(/uebersicht|onboarding/);
  });

  test('Mahlzeit eintragen', async ({ page }) => {
    await page.goto('/mahlzeit/neu');
    await page.getByLabel(/menge/i).fill('120');
    await page.getByRole('button', { name: /speichern|eintragen/i }).click();
    await page.waitForURL(/uebersicht/);
    await expect(page.getByText(/ml/)).toBeVisible();
  });
});

test.describe('Navigation', () => {
  test.skip(!hasStack, 'Benötigt laufendes Supabase (E2E_SUPABASE_READY).');

  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/e-?mail/i).fill(process.env.E2E_EMAIL ?? 'demo@example.com');
    await page.getByLabel(/passwort/i).fill(process.env.E2E_PASSWORD ?? 'demo-passwort');
    await page.getByRole('button', { name: /anmelden/i }).click();
    await page.waitForURL(/uebersicht|onboarding/);
  });

  test('zeigt Wachstum statt Gewicht/Verlauf in der Navigation', async ({ page }) => {
    await page.goto('/uebersicht');
    await expect(page.getByRole('link', { name: /^Wachstum$/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /^Verlauf$/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^Gewicht$/i })).toHaveCount(0);
  });

  test('Verlauf leitet zur Übersicht um', async ({ page }) => {
    await page.goto('/verlauf');
    await expect(page).toHaveURL(/uebersicht/);
  });

  test('Gewicht leitet zu Wachstum um', async ({ page }) => {
    await page.goto('/gewicht');
    await expect(page).toHaveURL(/wachstum/);
  });

  test('Wachstumsseite ist erreichbar', async ({ page }) => {
    await page.goto('/wachstum');
    await expect(page.getByRole('heading', { name: /^Wachstum$/i })).toBeVisible();
  });
});

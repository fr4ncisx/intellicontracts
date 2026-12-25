import { test, expect } from '@playwright/test';

test.describe('Landing Page & AppShell Navigation Interactive Suite', () => {
  test('exercises all navigation header buttons, language switcher, and theme', async ({ page }) => {
    await page.goto('/');

    const mainContainer = page.locator('div.min-h-screen').first();
    await expect(mainContainer).toHaveClass(/bg-canvas|bg-slate-950/);

    const logoLink = page.locator('header').getByRole('link', { name: /IntelliContracts/i });
    await expect(logoLink).toBeVisible();

    const enBtn = page.locator('header').getByRole('button', { name: 'English' });
    const esBtn = page.locator('header').getByRole('button', { name: 'Español' });
    await expect(enBtn).toBeVisible();
    await expect(esBtn).toBeVisible();

    await enBtn.click();
    await expect(enBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('header').getByRole('link', { name: 'Verify' })).toBeVisible();

    await esBtn.click();
    await expect(esBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('header').getByRole('link', { name: /Verificar|Verify/i })).toBeVisible();

    const verifyHeaderLink = page.locator('header').getByRole('link', { name: /Verificar|Verify/i });
    await expect(verifyHeaderLink).toBeVisible();
    await verifyHeaderLink.click();
    await expect(page).toHaveURL(/\/verify/);
    await page.goto('/');

    const signInHeaderBtn = page.locator('header').getByRole('link', { name: /Iniciar Sesión|Sign In/i });
    await expect(signInHeaderBtn).toBeVisible();
    await signInHeaderBtn.click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/');

    const registerHeaderBtn = page.locator('header').getByRole('link', { name: /Crear Cuenta|Create Account|Get Started|Comenzar/i });
    await expect(registerHeaderBtn).toBeVisible();
    await registerHeaderBtn.click();
    await expect(page).toHaveURL(/\/register/);
    await page.goto('/');
  });

  test('interacts with hero CTAs and navigates to register and how-it-works', async ({ page }) => {
    await page.goto('/');

    const heroSection = page.locator('section').first();
    const ctaPrimary = heroSection.locator('a[href="/register"]').first();
    await expect(ctaPrimary).toBeVisible();

    const ctaSecondary = heroSection.locator('a[href="/how-it-works"]').first();
    await expect(ctaSecondary).toBeVisible();

    await ctaSecondary.click();
    await expect(page).toHaveURL(/\/how-it-works/);
  });

  test('iterates through all contract template preview tabs and asserts active states', async ({ page }) => {
    await page.goto('/');

    const templatesSection = page.locator('#templates');
    await templatesSection.scrollIntoViewIfNeeded();

    const templateTabs = templatesSection.getByRole('tab');
    const tabCount = await templateTabs.count();
    expect(tabCount).toBeGreaterThanOrEqual(3);

    for (let i = 0; i < tabCount; i++) {
      const tab = templateTabs.nth(i);
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
    }
  });

  test('provides responsive mobile hamburger navigation drawer with interactive toggles', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');

    const menuButton = page.getByRole('button', { name: /Abrir menú|Open menu/i });
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    const closeMenuButton = page.getByRole('button', { name: /Cerrar menú|Close menu/i });
    await expect(closeMenuButton).toBeVisible();

    const verifyLink = page.locator('header').getByRole('link', { name: /Verificar|Verify/i });
    await expect(verifyLink).toBeVisible();

    await closeMenuButton.click();
    await expect(page.getByRole('button', { name: /Abrir menú|Open menu/i })).toBeVisible();
  });
});

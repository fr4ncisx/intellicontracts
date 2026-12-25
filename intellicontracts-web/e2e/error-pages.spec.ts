import { test, expect } from '@playwright/test';

test.describe('HTTP Error Pages (404, 401, 403, 429)', () => {
  test('non-existent route renders canonical 404 error page and navigates home', async ({ page }) => {
    await page.goto('/non-existent-contract-xyz');

    await expect(page.getByText('HTTP 404')).toBeVisible();
    await expect(
      page.getByRole('heading', {
        name: /404 - Documento o Página No Encontrada|Contract or Page Not Found/i,
      }),
    ).toBeVisible();

    const returnBtn = page.getByRole('link', {
      name: /Volver al Inicio|Return to Home/i,
    });
    await expect(returnBtn).toBeVisible();
    await returnBtn.click();
    await expect(page).toHaveURL('/');
  });

  test('unauthorized route renders 401 error page and navigates to login', async ({ page }) => {
    await page.goto('/unauthorized');

    await expect(page.getByText('HTTP 401')).toBeVisible();
    await expect(
      page.getByRole('heading', {
        name: /401 - Autenticación Requerida|Authentication Required/i,
      }),
    ).toBeVisible();

    const signInLink = page.getByRole('main').getByRole('link', {
      name: /Iniciar Sesión|Sign In/i,
    });
    await expect(signInLink).toBeVisible();
    await signInLink.click();
    await expect(page).toHaveURL('/login');
  });

  test('forbidden route renders 403 error page with cryptographic access explanation', async ({ page }) => {
    await page.goto('/forbidden');

    await expect(page.getByText('HTTP 403')).toBeVisible();
    await expect(
      page.getByRole('heading', {
        name: /403 - Acceso Denegado|Cryptographic Access Denied/i,
      }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', {
        name: /Ir a Mis Contratos|Go to My Contracts/i,
      }),
    ).toBeVisible();
  });

  test('rate-limited route renders 429 error page and navigates home', async ({ page }) => {
    await page.goto('/rate-limited');

    await expect(page.getByText('HTTP 429')).toBeVisible();
    await expect(
      page.getByRole('heading', {
        name: /429 - Límite de Peticiones Superado|Request Quota Exceeded/i,
      }),
    ).toBeVisible();

    const returnBtn = page.getByRole('link', {
      name: /Volver al Inicio|Return to Home/i,
    });
    await expect(returnBtn).toBeVisible();
    await returnBtn.click();
    await expect(page).toHaveURL('/');
  });
});

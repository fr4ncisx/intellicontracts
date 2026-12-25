import { test, expect } from '@playwright/test';
import { registerInteractiveTestUser } from './helpers/auth-helper';

test.describe('Real Contracts Vault & Lifecycle Management Suite (/contracts)', () => {
  test('displays empty state and interactive navigation for new user', async ({ page }) => {
    await registerInteractiveTestUser(page);
    await page.goto('/contracts');

    await expect(page.getByRole('heading', { name: /Contract Vault|Gestión de Contratos/i })).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /No agreements found|No se encontraron acuerdos/i }),
    ).toBeVisible();

    const backupDismiss = page.locator('button').filter({ has: page.locator('svg.lucide-x') }).first();
    if (await backupDismiss.isVisible()) {
      await backupDismiss.click();
    }

    const newBtn = page.getByRole('link', { name: /New Agreement|Nuevo Contrato|Draft/i }).first();
    await expect(newBtn).toBeVisible();
    await newBtn.click();

    await page.waitForURL('**/contracts/new', { timeout: 15000 });
    await expect(page).toHaveURL(/\/contracts\/new/);
  });

  test('displays populated vault, interacts with status filters, search, and contract details', async ({
    page,
  }) => {
    await registerInteractiveTestUser(page);
    await page.goto('/contracts/new');

    await page.fill('#freelancer-name', 'Sofia Valenzuela');
    await page.fill('#freelancer-email', 'sofia@devsec.io');
    await page.fill('#client-name', 'Quantum Cloud Systems');
    await page.fill('#client-email', 'procurement@quantumcloud.com');
    await page.fill('#client-taxid', 'US-EIN-77-9988112');

    const canvas = page.locator('canvas');
    await canvas.scrollIntoViewIfNeeded();
    await expect(canvas).toBeVisible();

    const box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + 25, box.y + 25);
      await page.mouse.down();
      await page.mouse.move(box.x + 90, box.y + 50, { steps: 5 });
      await page.mouse.move(box.x + 160, box.y + 25, { steps: 5 });
      await page.mouse.up();
    }

    const bindBtn = page.getByRole('button', { name: /Bind Visual Signature|Vincular Firma/i });
    await expect(bindBtn).toBeEnabled();
    await bindBtn.click();
    await expect(page.getByText(/Visual Signature Bound & Verified|Firma Visual Vinculada y Verificada/i)).toBeVisible();

    const submitBtn = page.locator('button[type="submit"]');
    await submitBtn.click();
    await expect(page.getByRole('heading', { name: /Contract Cryptographically Sealed|Contrato Sellado Criptográficamente/i })).toBeVisible({ timeout: 25000 });

    const signUrlInput = page.locator('input[readonly]');
    await expect(signUrlInput).toBeVisible();
    const signUrlValue = await signUrlInput.inputValue();
    const contractIdMatch = signUrlValue.match(/\/sign\/([a-zA-Z0-9_-]+)/);
    expect(contractIdMatch).not.toBeNull();
    const contractId = contractIdMatch ? contractIdMatch[1] : '';

    await page.goto('/contracts');
    await expect(page.getByRole('heading', { name: /Contract Vault|Gestión de Contratos/i })).toBeVisible();

    const contractCard = page.locator(`a[href="/contracts/${contractId}"]`);
    await expect(contractCard).toBeVisible({ timeout: 15000 });

    const pendingTab = page.getByRole('button', { name: /PENDING SIGNATURES|Pendiente de Firma|Pendientes/i });
    if (await pendingTab.isVisible()) {
      await pendingTab.click();
      await expect(contractCard).toBeVisible();
    }

    const fullySignedTab = page.getByRole('button', { name: /FULLY SIGNED|Completados|Firmados/i });
    if (await fullySignedTab.isVisible()) {
      await fullySignedTab.click();
      await expect(page.getByRole('heading', { name: /No agreements found|No se encontraron acuerdos/i })).toBeVisible();
    }

    const allTab = page.getByRole('button', { name: /All Contracts|Todos los Contratos|Todos/i });
    if (await allTab.isVisible()) {
      await allTab.click();
      await expect(contractCard).toBeVisible();
    }

    const searchInput = page.getByPlaceholder(/Search contracts|Buscar contratos/i);
    if (await searchInput.isVisible()) {
      await searchInput.fill('Full-Stack');
      await expect(contractCard).toBeVisible();

      await searchInput.fill('NonExistentMatchXYZ');
      await expect(page.getByRole('heading', { name: /No agreements found|No se encontraron acuerdos/i })).toBeVisible();

      await searchInput.clear();
      await expect(contractCard).toBeVisible();
    }

    await page.goto(`/contracts/${contractId}`);
    await expect(page.getByRole('heading', { name: /Full-Stack.*Development/i }).first()).toBeVisible({ timeout: 20000 });

    const copyHashBtn = page.locator('button').filter({ hasText: /Copy|Copiar/i }).first();
    if (await copyHashBtn.isVisible()) {
      await copyHashBtn.click();
    }

    const backLink = page.locator('main a[href="/contracts"]').first();
    if (await backLink.isVisible()) {
      await backLink.click();
      await page.waitForURL('**/contracts', { timeout: 15000 });
      await expect(page).toHaveURL(/\/contracts/);
    }
  });
});

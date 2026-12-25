import { test, expect } from '@playwright/test';
import { registerInteractiveTestUser } from './helpers/auth-helper';

test.describe('Real Cryptographic Signer Portal Suite (/sign/[id])', () => {
  let activeContractId: string = '';

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await registerInteractiveTestUser(page);
    await page.goto('/contracts/new');

    await page.fill('#freelancer-name', 'Ing. Mateo Sandoval');
    await page.fill('#freelancer-email', 'mateo@sandoval-engineering.io');
    await page.fill('#client-name', 'Apex Enterprise Systems Corp');
    await page.fill('#client-email', 'procurement@apex-systems.com');
    await page.fill('#client-taxid', 'US-EIN-99-4433221');

    const canvas = page.locator('canvas');
    await canvas.scrollIntoViewIfNeeded();
    await expect(canvas).toBeVisible();

    const box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + 30, box.y + 30);
      await page.mouse.down();
      await page.mouse.move(box.x + 100, box.y + 60, { steps: 5 });
      await page.mouse.move(box.x + 180, box.y + 30, { steps: 5 });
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
    const match = signUrlValue.match(/\/sign\/([a-zA-Z0-9_-]+)/);
    expect(match).not.toBeNull();
    activeContractId = match ? match[1] : '';
    await page.close();
  });

  test('requires 6-digit PIN and displays error message on invalid PIN from live backend', async ({ page }) => {
    await page.goto(`/sign/${activeContractId}`);
    await expect(page.getByRole('heading', { name: /Enter.*PIN|Introduce el PIN/i })).toBeVisible();

    const pinInput = page.locator('#pin-input');
    await expect(pinInput).toBeVisible();
    await pinInput.fill('000000');

    const unlockBtn = page.getByRole('button', { name: /Unlock Agreement|Acceder al Contrato|Unlock/i });
    await unlockBtn.click();

    const alert = page.locator('form [role="alert"]');
    await expect(alert).toBeVisible();
  });

  test('unlocks contract terms with real PIN 123456, binds visual signature, and executes bilateral seal in live PostgreSQL', async ({
    page,
  }) => {
    await page.goto(`/sign/${activeContractId}`);

    const pinInput = page.locator('#pin-input');
    await pinInput.fill('123456');

    const unlockBtn = page.getByRole('button', { name: /Unlock Agreement|Acceder al Contrato|Unlock/i });
    await unlockBtn.click();

    await expect(page.getByText('PENDING_SIGNATURES')).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('heading', { name: /Full-Stack.*Development/i })).toBeVisible();

    const canvas = page.locator('canvas');
    await canvas.scrollIntoViewIfNeeded();
    await expect(canvas).toBeVisible();

    const box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + 35, box.y + 35);
      await page.mouse.down();
      await page.mouse.move(box.x + 110, box.y + 70, { steps: 5 });
      await page.mouse.move(box.x + 190, box.y + 40, { steps: 5 });
      await page.mouse.up();
    }

    const bindBtn = page.getByRole('button', { name: /Bind Visual Signature|Vincular Firma Visual/i });
    await expect(bindBtn).toBeEnabled();
    await bindBtn.click();

    await expect(page.getByText(/Visual signature bound:|Firma visual vinculada:/i)).toBeVisible();

    const signBtn = page.getByRole('button', { name: /Cryptographically Sign & Seal Contract|Firmar y Sellar Contrato/i });
    await expect(signBtn).toBeEnabled();
    await signBtn.click();

    await expect(page.getByRole('heading', { name: /Contract Fully Executed & Sealed|Contrato Totalmente Formalizado y Sellado/i })).toBeVisible({ timeout: 25000 });
    await expect(page.getByText(/Both parties have successfully signed|El acuerdo cuenta con la firma de ambas partes/i)).toBeVisible();

    const copyBtn = page.locator('button').filter({ hasText: /Copy|Copiar/i }).first();
    if (await copyBtn.isVisible()) {
      await copyBtn.click();
    }

    const verifyLink = page.getByRole('link', { name: /Verify in Public Portal|Verificar en Portal Público/i });
    await expect(verifyLink).toBeVisible();
    await verifyLink.click();

    await page.waitForURL('**/verify**', { timeout: 15000 });
    await expect(page).toHaveURL(/\/verify/);
  });
});

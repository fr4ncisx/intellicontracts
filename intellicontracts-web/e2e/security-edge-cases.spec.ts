import { test, expect } from '@playwright/test';
import { registerInteractiveTestUser } from './helpers/auth-helper';

test.describe('Real Security Edge Cases & Resilient Hardening Suite', () => {
  let realCanonicalHash = '';

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await registerInteractiveTestUser(page);
    await page.goto('/contracts/new');

    await page.fill('#freelancer-name', 'SecOps Engineer');
    await page.fill('#freelancer-email', 'secops@enterprise-vault.org');
    await page.fill('#client-name', 'Security Auditor Corp');
    await page.fill('#client-email', 'audit@sec-auditor.com');
    await page.fill('#client-taxid', 'US-EIN-00-1122334');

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

    const submitBtn = page.locator('button[type="submit"]');
    await submitBtn.click();
    await expect(page.getByRole('heading', { name: /Contract Cryptographically Sealed|Contrato Sellado Criptográficamente/i })).toBeVisible({ timeout: 25000 });

    const signUrlInput = page.locator('input[readonly]');
    await expect(signUrlInput).toBeVisible();
    const signUrlValue = await signUrlInput.inputValue();
    const match = signUrlValue.match(/\/sign\/([a-zA-Z0-9_-]+)/);
    expect(match).not.toBeNull();
    const contractId = match ? match[1] : '';

    const publicRes = await page.request.get(`http://localhost:3001/api/v1/public/contracts/${contractId}`);
    expect(publicRes.ok()).toBeTruthy();
    const publicData = await publicRes.json();
    realCanonicalHash = publicData.canonicalHashSha256;

    await page.close();
  });

  test('validates incorrect PIN rejection and security alert in ZK verification', async ({
    page,
  }) => {
    await page.goto('/verify');
    await page.fill('#hash-search-input', realCanonicalHash);
    await page.click('button[type="submit"]');

    const unlockBtn = page.getByRole('button', { name: /Unlock|Desbloquear/i });
    await expect(unlockBtn).toBeVisible({ timeout: 15000 });
    await unlockBtn.click();
    await expect(page.getByRole('heading', { name: /Security PIN|PIN de Seguridad|PIN/i })).toBeVisible();

    const pinInput = page.locator('#pin-input');
    await pinInput.fill('999999');
    const submitPinBtn = page.locator('form button[type="submit"]').last();
    await submitPinBtn.click();

    await expect(page.locator('form [role="alert"]')).toBeVisible({ timeout: 10000 });
  });

  test('prevents access to unauthorized actions and navigates safely', async ({ page }) => {
    await page.goto('/unauthorized');

    await expect(page.getByText('HTTP 401')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Authentication Required|Autenticación Requerida/i })).toBeVisible();

    const signInBtn = page.getByRole('main').getByRole('link', { name: /Sign In to Account|Iniciar Sesión/i });
    await expect(signInBtn).toHaveAttribute('href', '/login');
  });

  test('validates tampered keystore structure during disaster recovery import', async ({
    page,
  }) => {
    await page.goto('/settings/keys');

    const restoreBtn = page.getByRole('button', { name: /Restaurar Firma|Restore Signature|Restore Keystore/i });
    await restoreBtn.click();

    const tamperedBackup = JSON.stringify({
      version: '1.0.0',
      algorithm: 'AES-256-GCM',
      ciphertext: 'tampered-data-block',
    });

    await page.fill('#import-json', tamperedBackup);
    await page.fill('#import-passphrase', 'ValidPassphrase123!');
    await page.click('button:has-text("Decrypt & Restore")');

    const feedback = page.locator('.text-rose-300');
    await expect(feedback).toBeVisible();
  });
});

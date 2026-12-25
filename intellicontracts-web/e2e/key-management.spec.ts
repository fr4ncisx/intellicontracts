import { test, expect } from '@playwright/test';

test.describe('Key Management & Keystore Vault (/settings/keys)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/settings/keys');
  });

  test('generates or loads active ECDSA P-256 identity with RFC 7638 thumbprint', async ({ page }) => {
    await expect(
      page.getByRole('heading', { level: 1, name: /Firma Digital|Digital Signature|Cryptographic Keystore/i }),
    ).toBeVisible();

    await expect(page.getByText(/Firma Digital Activa|Active Digital Signature|Active in IndexedDB/i)).toBeVisible();
    await expect(page.getByText(/Identificador de Firma Digital|Digital Signature Identifier|RFC 7638/i)).toBeVisible();

    const jwkBlock = page.locator('pre');
    await expect(jwkBlock).toBeVisible();
    await expect(jwkBlock).toContainText('"crv": "P-256"');
    await expect(jwkBlock).toContainText('"kty": "EC"');
  });

  test('validates export backup passphrase length and confirmation match', async ({ page }) => {
    const exportBtn = page.getByRole('button', { name: /Guardar Copia de Seguridad|Save Secure Signature|Export Encrypted/i });
    await exportBtn.click();

    await expect(page.getByRole('heading', { name: /Export Encrypted Keystore|Copia de Seguridad/i })).toBeVisible();

    await page.fill('#export-passphrase', '1234');
    await page.fill('#export-confirm', '1234');
    await page.click('button:has-text("Export & Download")');

    await expect(
      page.getByText('Passphrase must be at least 8 characters long.'),
    ).toBeVisible();

    await page.fill('#export-passphrase', 'StrongPassphrase123!');
    await page.fill('#export-confirm', 'MismatchPassphrase456!');
    await page.click('button:has-text("Export & Download")');

    await expect(
      page.getByText('Passphrase confirmation does not match.'),
    ).toBeVisible();
  });

  test('rejects corrupted JSON or invalid passphrase during keystore import', async ({ page }) => {
    const importBtn = page.getByRole('button', { name: /Restaurar Firma|Restore Signature|Restore Keystore/i });
    await importBtn.click();

    await expect(page.getByRole('heading', { name: /Restore Keystore|Restaurar Firma/i })).toBeVisible();

    await page.fill('#import-json', '{ invalid json syntax');
    await page.fill('#import-passphrase', 'AnyPassphrase123!');
    await page.click('button:has-text("Decrypt & Restore")');

    const feedback = page.locator('.border-l-danger');
    await expect(feedback).toBeVisible();
  });
});

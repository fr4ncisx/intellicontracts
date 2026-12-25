import { test, expect } from '@playwright/test';
import { registerInteractiveTestUser } from './helpers/auth-helper';

test.describe('Real Public Contract Verification & Zero-Knowledge Suite', () => {
  let realContractId = '';
  let realCanonicalHash = '';

  test.beforeAll(async ({ browser }) => {
    const page = await browser.newPage();
    await registerInteractiveTestUser(page);
    await page.goto('/contracts/new');

    await page.fill('#freelancer-name', 'Lucia Navarro');
    await page.fill('#freelancer-email', 'lucia@navarro-security.dev');
    await page.fill('#client-name', 'CyberShield Solutions');
    await page.fill('#client-email', 'legal@cybershield.io');
    await page.fill('#client-taxid', 'US-EIN-55-6677889');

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
    realContractId = match ? match[1] : '';

    const publicRes = await page.request.get(`http://localhost:3001/api/v1/public/contracts/${realContractId}`);
    expect(publicRes.ok()).toBeTruthy();
    const publicData = await publicRes.json();
    realCanonicalHash = publicData.canonicalHashSha256;
    expect(realCanonicalHash).toHaveLength(64);

    await page.close();
  });

  test.beforeEach(async ({ page }) => {
    await page.goto('/verify');
  });

  test('renders verification input, zero-knowledge explanation, and disables submit when empty', async ({
    page,
  }) => {
    await expect(
      page.getByRole('heading', { level: 1, name: /Contract Verifier|Verificador de Contratos|Public Contract Verification/i }),
    ).toBeVisible();

    const searchInput = page.locator('#hash-search-input');
    await expect(searchInput).toBeVisible();
    await expect(searchInput).toHaveAttribute('required', '');

    const verifyBtn = page.getByRole('button', { name: /Verify Contract|Verificar Contrato|Verify/i });
    await expect(verifyBtn).toBeDisabled();
    await expect(verifyBtn).toHaveClass(/cursor-not-allowed/);

    await searchInput.fill('abc');
    await expect(verifyBtn).toBeEnabled();
  });

  test('displays error message when querying non-existent contract hash from live backend (404)', async ({
    page,
  }) => {
    await page.fill('#hash-search-input', 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff');
    await page.click('button[type="submit"]');

    const errorAlert = page.locator('main [role="alert"]');
    await expect(errorAlert).toBeVisible({ timeout: 15000 });
    await expect(errorAlert).toContainText(/Not Found|No Encontrado|Certificate or Document Not Found/i);
  });

  test('retrieves real contract by SHA-256 hash, displays masked parties and RFC 8785 fingerprint', async ({
    page,
  }) => {
    await page.fill('#hash-search-input', realCanonicalHash);
    await page.click('button[type="submit"]');

    await expect(page.getByRole('heading', { name: /Full-Stack.*Development/i })).toBeVisible({ timeout: 15000 });
    await expect(page.getByText(realCanonicalHash.slice(0, 16))).toBeVisible();

    const unlockBtn = page.getByRole('button', { name: /Unlock|Desbloquear/i });
    await expect(unlockBtn).toBeVisible();
  });

  test('handles incorrect PIN failure and successful PIN unmasking against live backend', async ({
    page,
  }) => {
    await page.fill('#hash-search-input', realCanonicalHash);
    await page.click('button[type="submit"]');

    const unlockBtn = page.getByRole('button', { name: /Unlock|Desbloquear/i });
    await expect(unlockBtn).toBeVisible({ timeout: 15000 });
    await unlockBtn.click();

    const pinInput = page.locator('#pin-input');
    await expect(pinInput).toBeVisible();
    await pinInput.fill('000000');

    const submitPinBtn = page.locator('form button[type="submit"]').last();
    await submitPinBtn.click();

    await expect(page.locator('form [role="alert"]')).toBeVisible({ timeout: 10000 });

    await pinInput.fill('123456');
    await submitPinBtn.click();

    await expect(
      page.getByText(/Pendiente de Firma|Pending Signatures/i).first(),
    ).toBeVisible({ timeout: 15000 });
  });

  test('loads valid sample contract on clicking sample button and verifies successfully against backend', async ({
    page,
  }) => {
    const sampleBtn = page.getByRole('button', { name: /Ver ejemplo|View Sample/i });
    await expect(sampleBtn).toBeVisible();
    await sampleBtn.click();

    const searchInput = page.locator('#hash-search-input');
    await expect(searchInput).toHaveValue('59bb9238db7f8b43b14f73e837dec350c25a812e9f2da1ac8ea94f619180e32a');

    await expect(
      page.getByRole('heading', { name: /Distributed Cloud Architecture/i }),
    ).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('59bb9238db7f8b43')).toBeVisible();
  });
});


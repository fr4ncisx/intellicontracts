import { test, expect } from '@playwright/test';
import { Client } from 'pg';
import * as process from 'node:process';

const DB_URL =
  process.env.DATABASE_URL ||
  'postgresql://postgres:admin@localhost:5432/intellicontracts_db?schema=public';

test.describe('Fullstack Real PostgreSQL Lifecycle E2E Suite', () => {
  test.setTimeout(90000);

  const timestamp = Date.now();
  const testUserEmail = `e2e-freelancer-${timestamp}@intellicontracts.io`;
  const testUserName = `Elena Rostova Architect ${timestamp}`;
  const testPassword = 'SecurePassword123!';

  const clientEmail = `client-${timestamp}@acme-corp.com`;
  const clientLegalName = `Acme Enterprise Corp ${timestamp}`;
  const clientTaxId = `US-EIN-${timestamp.toString().slice(-6)}`;

  let pgClient: Client;
  let createdContractId: string = '';

  test.beforeAll(async () => {
    pgClient = new Client({ connectionString: DB_URL });
    await pgClient.connect();
  });

  test.afterAll(async () => {
    if (pgClient) {
      await pgClient.end();
    }
  });

  test('executes complete contract lifecycle against live NestJS API and real PostgreSQL', async ({
    page,
  }) => {
    // ------------------------------------------------------------------------
    // STEP 1: Freelancer Registration & JWT Session in PostgreSQL
    // ------------------------------------------------------------------------
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /Create.*Account|Crear.*Cuenta/i })).toBeVisible();

    await page.fill('#reg-fullname', testUserName);
    await page.fill('#reg-birthdate', '1990-05-15');

    const countryBox = page.locator('#reg-country').locator('..');
    await page.locator('#reg-country').click();
    await countryBox.locator('input[type="text"]').fill('Spain');
    await countryBox.locator('[role="option"]', { hasText: 'Spain' }).first().click();

    const stateBox = page.locator('#reg-state').locator('..');
    await page.locator('#reg-state').click();
    await stateBox.locator('input[type="text"]').fill('Madrid');
    await stateBox.locator('[role="option"]', { hasText: 'Madrid' }).first().click();

    const cityBox = page.locator('#reg-city').locator('..');
    await page.locator('#reg-city').click();
    await cityBox.locator('input[type="text"]').fill('Madrid');
    await cityBox.locator('[role="option"]', { hasText: 'Madrid' }).first().click();

    await page.fill('#reg-phone', '612345678');
    await page.fill('#reg-email', testUserEmail);
    await page.fill('#reg-password', testPassword);
    await page.fill('#reg-confirm-password', testPassword);

    await page.click('button[type="submit"]');

    await page.waitForURL('**/contracts', { timeout: 20000 });
    await expect(page).toHaveURL(/\/contracts/);

    // Verify token is NOT leaked into localStorage (OWASP XSS mitigation)
    const leakedToken = await page.evaluate(() =>
      localStorage.getItem('intellicontracts_auth_token'),
    );
    expect(leakedToken).toBeNull();

    // Verify session is stored securely in HttpOnly cookie
    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find(
      (c) => c.name === 'intellicontracts_session',
    );
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);

    // Verify user row directly in PostgreSQL
    const userRes = await pgClient.query(
      'SELECT id, email, full_name FROM "User" WHERE email = $1',
      [testUserEmail],
    );
    expect(userRes.rows.length).toBe(1);
    expect(userRes.rows[0].email).toBe(testUserEmail);
    expect(userRes.rows[0].full_name).toBe(testUserName);

    await page.goto('/contracts/new');
    await expect(
      page.getByRole('heading', {
        name: /New Technology Services Agreement|Nuevo Contrato de Servicios|Cryptographic Contract Assembly/i,
      }),
    ).toBeVisible();

    await page.fill('#freelancer-name', testUserName);
    await page.fill('#freelancer-email', testUserEmail);
    await page.fill('#client-name', clientLegalName);
    await page.fill('#client-email', clientEmail);
    await page.fill('#client-taxid', clientTaxId);

    const canvas = page.locator('canvas');
    await canvas.scrollIntoViewIfNeeded();
    await expect(canvas).toBeVisible();

    const box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + 30, box.y + 30);
      await page.mouse.down();
      await page.mouse.move(box.x + 120, box.y + 60, { steps: 5 });
      await page.mouse.move(box.x + 200, box.y + 30, { steps: 5 });
      await page.mouse.up();
    }

    const bindSignatureBtn = page.getByRole('button', {
      name: /Bind Visual Signature|Vincular Firma/i,
    });
    await expect(bindSignatureBtn).toBeEnabled();
    await bindSignatureBtn.click();
    await expect(
      page.getByText(/Visual Signature Bound & Verified|Firma Visual Vinculada y Verificada/i),
    ).toBeVisible();

    const submitBtn = page.locator('button[type="submit"]');
    await submitBtn.click();

    await expect(
      page.getByRole('heading', {
        name: /Contract Cryptographically Sealed|Contrato Sellado Criptográficamente/i,
      }),
    ).toBeVisible({ timeout: 20000 });
    await expect(page.getByText('PENDING_SIGNATURES')).toBeVisible();

    const signUrlInput = page.locator('input[readonly]');
    await expect(signUrlInput).toBeVisible();
    const signUrlValue = await signUrlInput.inputValue();
    expect(signUrlValue).toContain('/sign/');

    const contractIdMatch = signUrlValue.match(/\/sign\/([a-f0-9-]+)/i);
    expect(contractIdMatch).not.toBeNull();
    createdContractId = contractIdMatch ? contractIdMatch[1] : '';
    expect(createdContractId).toBeTruthy();

    const contractDbRes = await pgClient.query(
      'SELECT id, title, status, canonical_hash_sha256, verification_pin_hash FROM "Contract" WHERE id = $1',
      [createdContractId],
    );
    expect(contractDbRes.rows.length).toBe(1);
    expect(contractDbRes.rows[0].status).toBe('PENDING_SIGNATURES');
    expect(contractDbRes.rows[0].canonical_hash_sha256).toHaveLength(64);
    expect(contractDbRes.rows[0].verification_pin_hash).toBeTruthy();

    const sigDbRes = await pgClient.query(
      'SELECT id, party_id, signature_algorithm, signature_base64 FROM "ContractSignature" WHERE contract_id = $1',
      [createdContractId],
    );
    expect(sigDbRes.rows.length).toBe(1);
    expect(sigDbRes.rows[0].signature_algorithm).toBe('ECDSA_P256_SHA256');

    await page.goto(`/sign/${createdContractId}`);

    await expect(
      page.getByRole('heading', {
        name: /Enter Security PIN|Introduce el PIN de 6 dígitos|PIN/i,
      }),
    ).toBeVisible();
    const pinInput = page.locator('#pin-input');
    await expect(pinInput).toBeVisible();

    await pinInput.fill('123456');
    const unlockBtn = page.getByRole('button', {
      name: /Unlock Contract Terms|Acceder al Contrato|Unlock/i,
    });
    await unlockBtn.click();

    await expect(
      page.getByRole('heading', {
        name: /Full-Stack|Desarrollo Web|Technology Services/i,
      }),
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('PENDING_SIGNATURES')).toBeVisible();

    const clientCanvas = page.locator('canvas');
    await clientCanvas.scrollIntoViewIfNeeded();
    await expect(clientCanvas).toBeVisible();

    const clientBox = await clientCanvas.boundingBox();
    if (clientBox) {
      await page.mouse.move(clientBox.x + 25, clientBox.y + 25);
      await page.mouse.down();
      await page.mouse.move(clientBox.x + 110, clientBox.y + 55, { steps: 5 });
      await page.mouse.move(clientBox.x + 190, clientBox.y + 35, { steps: 5 });
      await page.mouse.up();
    }

    const clientBindBtn = page.getByRole('button', {
      name: /Bind Visual Signature|Vincular Firma/i,
    });
    await expect(clientBindBtn).toBeEnabled();
    await clientBindBtn.click();
    await expect(
      page.getByText(/Visual signature bound|Firma Visual Vinculada/i),
    ).toBeVisible();

    const clientSignBtn = page.getByRole('button', {
      name: /Cryptographically Sign|Formalizar y Firmar|Formalizar Acuerdo/i,
    });
    await expect(clientSignBtn).toBeEnabled();
    await clientSignBtn.click();

    await expect(
      page.getByRole('heading', {
        name: /Contract Fully Executed|Contrato Formalizado|Acuerdo Formalizado|Firmado/i,
      }),
    ).toBeVisible({ timeout: 20000 });

    const finalContractRes = await pgClient.query(
      'SELECT status, fully_signed_at_utc FROM "Contract" WHERE id = $1',
      [createdContractId],
    );
    expect(finalContractRes.rows[0].status).toBe('FULLY_SIGNED');
    expect(finalContractRes.rows[0].fully_signed_at_utc).not.toBeNull();

    const allSigsRes = await pgClient.query(
      'SELECT id, signature_algorithm FROM "ContractSignature" WHERE contract_id = $1',
      [createdContractId],
    );
    expect(allSigsRes.rows.length).toBe(2);

    await page.goto('/verify');
    await expect(
      page.getByRole('heading', {
        name: /Public Contract Verification|Verificador de Contratos|Contract Verifier/i,
      }),
    ).toBeVisible();

    const hashSearchInput = page.locator('#hash-search-input');
    await hashSearchInput.fill(createdContractId);

    const verifyHashBtn = page.locator('form button[type="submit"]');
    await expect(verifyHashBtn).toBeEnabled();
    await verifyHashBtn.click();

    await expect(
      page.getByRole('heading', {
        name: /Full-Stack|Desarrollo Web|Technology Services/i,
      }),
    ).toBeVisible({ timeout: 10000 });
    await expect(
      page.getByText(/CRYPTOGRAPHICALLY CERTIFIED|CERTIFICADO CRIPTOGRÁFICAMENTE/i),
    ).toBeVisible();

    const unlockAuditBtn = page.getByRole('button', {
      name: /Unlock with PIN|Acceder con PIN|PIN/i,
    });
    await expect(unlockAuditBtn).toBeVisible();
    await unlockAuditBtn.click();

    await expect(
      page.getByRole('heading', {
        name: /Enter Security PIN|Introduce el PIN de 6 dígitos|PIN/i,
      }),
    ).toBeVisible();
    const verifyPinInput = page.locator('#pin-input');
    await verifyPinInput.fill('123456');

    const submitVerifyPinBtn = page.locator('form button[type="submit"]').last();
    await submitVerifyPinBtn.click();

    await expect(
      page.getByText(/Acuerdo Verificado Criptográficamente|Agreement Cryptographically Verified|SHA-256/i),
    ).toBeVisible({ timeout: 10000 });
  });
});

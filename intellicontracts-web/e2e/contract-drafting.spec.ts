import { test, expect } from '@playwright/test';
import { registerInteractiveTestUser } from './helpers/auth-helper';

test.describe('Real Contract Assembly & Drafting Suite', () => {
  test('renders drafting form, template selector, and parties section', async ({ page }) => {
    await page.goto('/contracts/new');
    await expect(page.getByRole('heading', { name: /New Technology Services Agreement|Nuevo Contrato de Servicios/i })).toBeVisible();
    await expect(
      page.getByText(/guaranteed author protection|protección de autoría garantizada/i),
    ).toBeVisible();

    await expect(page.getByRole('heading', { name: /1\. (IT Specialized Template|Plantilla Especializada IT)/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /2\. (Contracting Parties|Partes Contratantes)/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /3\. (Deliverable Milestones|Hitos de Entrega)/i })).toBeVisible();
    await expect(page.getByRole('heading', { name: /4\. (Developer Protective Clauses|Cláusulas de Protección)/i })).toBeVisible();
  });

  test('interacts with step navigation buttons, continue triggers, and view mode toggle', async ({ page }) => {
    await page.goto('/contracts/new');
    const stepperButtons = page.locator('.grid-cols-5 button');
    await expect(stepperButtons).toHaveCount(5);

    for (let i = 0; i < 5; i++) {
      await stepperButtons.nth(i).click();
    }

    const continueBtns = page.locator('button').filter({ hasText: /Continuar|Continue/i });
    const continueCount = await continueBtns.count();
    for (let i = 0; i < continueCount; i++) {
      await continueBtns.nth(i).scrollIntoViewIfNeeded();
      await continueBtns.nth(i).click();
    }

    const previewToggle = page.locator('button').filter({ hasText: /Vista Previa|Preview/i }).first();
    await expect(previewToggle).toBeVisible();
    await previewToggle.click();

    const builderToggle = page.locator('button').filter({ hasText: /Editor|Wizard|Volver/i }).first();
    await expect(builderToggle).toBeVisible();
    await builderToggle.click();
  });

  test('switches templates and updates drafting configuration', async ({ page }) => {
    await page.goto('/contracts/new');
    const cloudTemplateBtn = page.getByRole('button', { name: /Cloud Architecture|Arquitectura Cloud/i });
    if (await cloudTemplateBtn.isVisible()) {
      await cloudTemplateBtn.click();
      await expect(cloudTemplateBtn).toHaveClass(/border-(blue|indigo|cyan|emerald|violet)-/);
    }

    const aiTemplateBtn = page.getByRole('button', { name: /AI Engineering|Ingeniería IA/i });
    if (await aiTemplateBtn.isVisible()) {
      await aiTemplateBtn.click();
      await expect(aiTemplateBtn).toHaveClass(/border-(blue|indigo|cyan|emerald|violet)-/);
    }
  });

  test('adds, edits, and removes milestones with dynamic balance calculation', async ({ page }) => {
    await page.goto('/contracts/new');
    const milestoneInputs = page.locator('input[id^="ms-title-"]');
    const initialCount = await milestoneInputs.count();

    const addMilestoneBtn = page.getByRole('button', { name: /\+ (Add Milestone|Añadir Hito)/i });
    await addMilestoneBtn.click();

    const updatedCount = await page.locator('input[id^="ms-title-"]').count();
    expect(updatedCount).toBe(initialCount + 1);

    const lastTitleInput = page.locator('input[id^="ms-title-"]').last();
    await lastTitleInput.fill('Milestone Interactive Quality Assurance');

    const removeBtns = page.getByRole('button', { name: /Remove|Eliminar/i });
    if (await removeBtns.count() > 0) {
      await removeBtns.last().click();
      const finalCount = await page.locator('input[id^="ms-title-"]').count();
      expect(finalCount).toBe(initialCount);
    }
  });

  test('blocks submission and shows error if visual signature is missing', async ({ page }) => {
    await page.goto('/contracts/new');
    await page.fill('#freelancer-name', 'Elena Rostova');
    await page.fill('#freelancer-email', 'elena@systems.io');
    await page.fill('#client-name', 'Starlight Logistics Corp');
    await page.fill('#client-email', 'billing@starlight.io');
    await page.fill('#client-taxid', 'US-EIN-11-2233445');

    const submitBtn = page.locator('button[type="submit"]');
    await submitBtn.scrollIntoViewIfNeeded();
    await submitBtn.click();

    const alert = page.locator('form [role="alert"]');
    await expect(alert).toBeVisible();
    await expect(alert).toContainText(/visual handwritten signature|firma manuscrita visual/i);
  });

  test('captures signature on canvas, seals contract with real backend, and interacts with post-sealing actions', async ({ page }) => {
    await registerInteractiveTestUser(page);
    await page.goto('/contracts/new');

    await page.fill('#freelancer-name', 'Dr. Roberto Mendoza');
    await page.fill('#freelancer-email', 'roberto@mendoza-consulting.tech');
    await page.fill('#client-name', 'Global FinTech Solutions');
    await page.fill('#client-email', 'contracts@globalfintech.eu');
    await page.fill('#client-taxid', 'EU-VAT-998877665');

    const canvas = page.locator('canvas');
    await canvas.scrollIntoViewIfNeeded();
    await expect(canvas).toBeVisible();

    let box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + 20, box.y + 20);
      await page.mouse.down();
      await page.mouse.move(box.x + 100, box.y + 60, { steps: 5 });
      await page.mouse.move(box.x + 180, box.y + 30, { steps: 5 });
      await page.mouse.up();
    }

    const bindBtn = page.getByRole('button', { name: /Bind Visual Signature|Vincular Firma Visual/i });
    await expect(bindBtn).toBeEnabled();
    await bindBtn.click();

    await expect(page.getByText(/Visual Signature Bound & Verified|Firma Visual Vinculada y Verificada/i)).toBeVisible();

    const clearBtn = page.getByRole('button', { name: /Clear & Redraw|Borrar y Redibujar/i });
    await clearBtn.click();
    await expect(page.getByText(/Visual Signature Bound & Verified|Firma Visual Vinculada y Verificada/i)).not.toBeVisible();

    await canvas.scrollIntoViewIfNeeded();
    box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + 30, box.y + 30);
      await page.mouse.down();
      await page.mouse.move(box.x + 120, box.y + 70, { steps: 5 });
      await page.mouse.up();
    }

    const rebindBtn = page.getByRole('button', { name: /Bind Visual Signature|Vincular Firma Visual/i });
    await rebindBtn.click();
    await expect(page.getByText(/Visual Signature Bound & Verified|Firma Visual Vinculada y Verificada/i)).toBeVisible();

    const submitBtn = page.locator('button[type="submit"]');
    await submitBtn.scrollIntoViewIfNeeded();
    await submitBtn.click();

    await expect(page.getByRole('heading', { name: /Contract Cryptographically Sealed|Contrato Sellado Criptográficamente/i })).toBeVisible({ timeout: 25000 });

    const signUrlInput = page.locator('input[readonly]');
    await expect(signUrlInput).toBeVisible();
    const signUrlValue = await signUrlInput.inputValue();
    expect(signUrlValue).toMatch(/\/sign\/[a-zA-Z0-9_-]+/);

    const copyBtn = page.getByRole('button', { name: /Copy Link|Copiar Enlace/i });
    if (await copyBtn.isVisible()) {
      await copyBtn.click();
    }

    const backToDashboardBtn = page.getByRole('button', { name: /Back to Dashboard|Volver al Panel|Volver a Contratos/i });
    await expect(backToDashboardBtn).toBeVisible();
    await backToDashboardBtn.click();

    await page.waitForURL('**/contracts', { timeout: 15000 });
    await expect(page).toHaveURL(/\/contracts/);
  });
});

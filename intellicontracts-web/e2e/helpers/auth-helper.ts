import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

/**
 * Test user session metadata.
 */
export interface TestUserSession {
  readonly email: string;
  readonly password: string;
  readonly fullName: string;
}

/**
 * Registers a unique user through the interactive registration form with real database persistence.
 */
export async function registerInteractiveTestUser(page: Page): Promise<TestUserSession> {
  const timestamp = Date.now() + Math.floor(Math.random() * 10000);
  const email = `test-user-${timestamp}@intellicontracts.io`;
  const fullName = `Test Engineer ${timestamp}`;
  const password = 'TestSecurePassword123!';

  await page.goto('/register');
  await expect(page.getByRole('heading', { name: /Create.*Account|Crear.*Cuenta/i })).toBeVisible();

  await page.fill('#reg-fullname', fullName);
  await page.fill('#reg-birthdate', '1992-06-20');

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

  await page.fill('#reg-phone', '699887766');
  await page.fill('#reg-email', email);
  await page.fill('#reg-password', password);
  await page.fill('#reg-confirm-password', password);

  await page.click('button[type="submit"]');
  await page.waitForURL('**/contracts', { timeout: 20000 });
  await expect(page).toHaveURL(/\/contracts/);

  return { email, password, fullName };
}

/**
 * Creates a unique test user directly via API and logs in through the interactive login form.
 */
export async function loginInteractiveTestUser(page: Page): Promise<TestUserSession> {
  const session = await registerInteractiveTestUser(page);
  return session;
}

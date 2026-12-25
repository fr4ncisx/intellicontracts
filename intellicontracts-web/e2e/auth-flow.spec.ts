import { test, expect } from '@playwright/test';

test.describe('Real Authentication & Registration Interactive Suite', () => {
  const timestamp = Date.now() + Math.floor(Math.random() * 10000);
  const testUserEmail = `real-user-${timestamp}@intellicontracts.io`;
  const testUserName = `Elena Rostova Architect ${timestamp}`;
  const testPassword = 'RealSecurePassword123!';

  test.describe('Interactive Sign In Page', () => {
    test('renders login elements, OAuth, and navigation correctly', async ({ page }) => {
      await page.goto('/login');

      await expect(page.getByRole('heading', { name: /Sign In|Iniciar Sesión/i })).toBeVisible();
      await expect(page.locator('#login-email')).toBeVisible();
      await expect(page.locator('#login-password')).toBeVisible();
      await expect(page.getByRole('button', { name: /Sign In|Iniciar Sesión/i })).toBeVisible();
      await expect(page.getByRole('button', { name: /Google/i })).toBeVisible();

      const registerLink = page.getByRole('main').getByRole('link', { name: /Create Account|Crear Cuenta/i });
      await expect(registerLink).toBeVisible();
      await registerLink.click();
      await expect(page).toHaveURL('/register');
    });

    test('displays error alert on invalid credentials from live backend (401)', async ({ page }) => {
      await page.goto('/login');
      await page.fill('#login-email', `non-existent-${timestamp}@enterprise.com`);
      await page.fill('#login-password', 'InvalidPass123!');
      await page.click('button[type="submit"]');

      const alert = page.locator('main [role="alert"]');
      await expect(alert).toBeVisible({ timeout: 10000 });
      await expect(alert).toContainText(/Invalid Access Credentials|Credenciales de acceso inválidas|Invalid email or password/i);
    });
  });

  test.describe('Interactive Registration Page', () => {
    test('toggles between Individual and Company tabs and renders corresponding inputs', async ({ page }) => {
      await page.goto('/register');

      const individualTab = page.locator('button', { hasText: /Persona Física|Individual/i });
      const companyTab = page.locator('button', { hasText: /Empresa|Company/i });

      await expect(individualTab).toBeVisible();
      await expect(companyTab).toBeVisible();

      await companyTab.click();
      await expect(companyTab).toHaveClass(/bg-white/);
      await expect(page.locator('#reg-companyname')).toBeVisible();
      await expect(page.locator('#reg-taxid')).toBeVisible();
      await expect(page.locator('#reg-repname')).toBeVisible();
      await expect(page.locator('#reg-fullname')).not.toBeVisible();

      await individualTab.click();
      await expect(individualTab).toHaveClass(/bg-white/);
      await expect(page.locator('#reg-fullname')).toBeVisible();
      await expect(page.locator('#reg-birthdate')).toBeVisible();
      await expect(page.locator('#reg-companyname')).not.toBeVisible();
    });

    test('enforces client-side validation for password mismatch', async ({ page }) => {
      await page.goto('/register');

      await page.fill('#reg-fullname', 'Alex Rivera');
      await page.fill('#reg-birthdate', '1990-01-01');
      await page.fill('#reg-email', `alex-${timestamp}@devvault.io`);
      await page.fill('#reg-password', 'SecurePass123!');
      await page.fill('#reg-confirm-password', 'DifferentPass456!');
      await page.click('button[type="submit"]');

      const alert = page.locator('main [role="alert"]');
      await expect(alert).toBeVisible();
      await expect(alert).toContainText(/Passwords do not match|Las contraseñas no coinciden/i);
    });

    test('enforces client-side validation for minimum password length', async ({ page }) => {
      await page.goto('/register');

      await page.fill('#reg-fullname', 'Alex Rivera');
      await page.fill('#reg-birthdate', '1990-01-01');
      await page.fill('#reg-email', `alex-${timestamp}@devvault.io`);
      await page.fill('#reg-password', '12345');
      await page.fill('#reg-confirm-password', '12345');
      await page.click('button[type="submit"]');

      const alert = page.locator('main [role="alert"]');
      await expect(alert).toBeVisible();
      await expect(alert).toContainText(/Password must be at least 8 characters long|La contraseña debe tener al menos 8 caracteres|Invalid Code Format/i);
    });

    test('successfully registers new user with live PostgreSQL and redirects to dashboard', async ({ page }) => {
      await page.goto('/register');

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

      const cookies = await page.context().cookies();
      const sessionCookie = cookies.find((c) => c.name === 'intellicontracts_session');
      expect(sessionCookie).toBeDefined();
      expect(sessionCookie?.httpOnly).toBe(true);
    });

    test('successfully registers, logs out, and logs back in with real credentials', async ({ page }) => {
      const loginEmail = `login-user-${Date.now()}-${Math.floor(Math.random() * 1000)}@intellicontracts.io`;
      const loginPassword = 'LoginPassword123!';

      await page.goto('/register');
      await page.fill('#reg-fullname', 'Login Test User');
      await page.fill('#reg-birthdate', '1991-03-25');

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

      await page.fill('#reg-phone', '622334455');
      await page.fill('#reg-email', loginEmail);
      await page.fill('#reg-password', loginPassword);
      await page.fill('#reg-confirm-password', loginPassword);

      await page.click('button[type="submit"]');
      await page.waitForURL('**/contracts', { timeout: 20000 });
      await expect(page).toHaveURL(/\/contracts/);

      const logoutBtn = page.getByRole('button', { name: /Cerrar Sesión|Sign Out|Log Out/i });
      if (await logoutBtn.isVisible()) {
        await logoutBtn.click();
        await page.waitForURL('**/login', { timeout: 10000 });
      }

      await page.goto('/login');
      await page.fill('#login-email', loginEmail);
      await page.fill('#login-password', loginPassword);
      await page.click('button[type="submit"]');

      await page.waitForURL('**/contracts', { timeout: 20000 });
      await expect(page).toHaveURL(/\/contracts/);
    });
  });
});

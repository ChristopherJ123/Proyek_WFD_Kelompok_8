import { test, expect, account } from '../fixtures/auth';

const newcomer = { username: 'new_member', email: 'new@example.test', password: 'Example-1234' };

test('UI-AUTH-01 login form is usable', async ({ login }) => {
    await login.open();
    await expect(login.identifier).toBeEditable();
    await expect(login.password).toHaveAttribute('type', 'password');
    await expect(login.submit).toBeEnabled();
    await expect(login.registerLink).toHaveAttribute('href', /\/register$/);
});

for (const [id, field] of [['02', 'username'], ['03', 'email']] as const) {
    test(`UI-AUTH-${id} sign in by ${field}`, async ({ login, dashboard, page }) => {
        await login.signIn(account[field], account.password);
        await dashboard.expectSignedIn();
        await page.reload();
        await dashboard.expectSignedIn();
    });
}

test('UI-AUTH-04 wrong password shows an error and leaves the user signed out', async ({ login, page }) => {
    await login.signIn(account.username, 'wrong-password');
    await login.expectError(/credentials|incorrect|invalid/i);
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login$/);
});

test('UI-AUTH-05 browser blocks empty required fields', async ({ login, page }) => {
    await login.open();
    await login.submit.click();
    await expect(login.identifier).toBeFocused();
    for (const input of [login.identifier, login.password]) {
        expect(await input.evaluate((field: HTMLInputElement) => field.validity.valueMissing)).toBe(true);
    }
    await expect(page).toHaveURL(/\/login$/);
});

test('UI-AUTH-06 show and hide the password without changing it', async ({ login }) => {
    await login.open();
    await login.password.fill('visibility-test');
    await login.visibilityToggle.click();
    await expect(login.password).toHaveAttribute('type', 'text');
    await login.visibilityToggle.click();
    await expect(login.password).toHaveAttribute('type', 'password');
    await expect(login.password).toHaveValue('visibility-test');
});

test('UI-AUTH-07 registration signs in the new member and persists the account', async ({ registration, dashboard, login }) => {
    await registration.register(newcomer);
    await dashboard.expectSignedIn();
    await dashboard.signOut();
    await login.signIn(newcomer.email, newcomer.password);
    await dashboard.expectSignedIn();
});

test('UI-AUTH-08 duplicate username is rejected', async ({ registration, page }) => {
    await registration.register({ ...newcomer, username: account.username, email: 'duplicate@example.test' });
    await registration.expectError(/username.*taken/i);
    await expect(page).toHaveURL(/\/register$/);
});

test('UI-AUTH-09 password confirmation must match', async ({ registration, page }) => {
    await registration.register({ ...newcomer, username: 'mismatch', email: 'mismatch@example.test' }, 'different');
    await registration.expectError(/password.*match/i);
    await expect(page).toHaveURL(/\/register$/);
});

test('UI-AUTH-10 logout ends access to the protected profile', async ({ login, dashboard, page }) => {
    await login.signIn(account.username, account.password);
    await dashboard.signOut();
    await page.goto('/profile');
    await expect(page).toHaveURL(/\/login$/);
});

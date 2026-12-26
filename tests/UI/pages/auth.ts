import { expect, type Page } from '@playwright/test';

abstract class GuestPage {
    constructor(protected readonly page: Page) {}

    get password() { return this.page.locator('#password'); }

    async expectError(message: RegExp) {
        const dialog = this.page.getByRole('dialog');
        await expect(dialog).toBeVisible();
        await expect(dialog).toContainText(message);
    }
}

export class LoginPage extends GuestPage {
    get identifier() { return this.page.locator('#username-email'); }
    get submit() { return this.page.getByRole('button', { name: 'Login', exact: true }); }
    get visibilityToggle() { return this.page.locator('[onclick="togglePassword()"]'); }
    get registerLink() { return this.page.getByRole('link', { name: 'Register' }); }

    async open() {
        await this.page.goto('/login');
        await expect(this.page.getByRole('heading', { name: 'Login Page' })).toBeVisible();
    }

    async signIn(identifier: string, password: string) {
        await this.open();
        await this.identifier.fill(identifier);
        await this.password.fill(password);
        await this.submit.click();
    }
}

export class RegistrationPage extends GuestPage {
    async register(user: { username: string; email: string; password: string }, confirmation = user.password) {
        await this.page.goto('/register');
        await this.page.locator('[name="username"]').fill(user.username);
        await this.page.locator('[name="email"]').fill(user.email);
        await this.page.locator('#birth_date').fill('2000-03-14');
        const genres = this.page.getByRole('combobox', { name: 'Favorite Genre(s)' });
        await genres.fill('Education');
        await expect(this.page.locator('.ts-dropdown .option.active')).toHaveText('Education');
        await genres.press('Enter');
        await expect(this.page.locator('#genres option:checked')).toHaveText('Education');
        await this.password.fill(user.password);
        await this.page.locator('#password_confirmation').fill(confirmation);
        await this.page.getByRole('button', { name: 'Register', exact: true }).click();
    }
}

export class DashboardPage {
    constructor(private readonly page: Page) {}

    private async openMenu() {
        await expect(this.page).toHaveURL(/\/dashboard$/);
        await this.page.locator('nav .group > a[href$="/profile"]').hover();
    }

    async expectSignedIn() {
        await this.openMenu();
        await expect(this.page.getByRole('link', { name: /^logout$/i })).toBeVisible();
    }

    async signOut() {
        await this.openMenu();
        await this.page.getByRole('link', { name: /^logout$/i }).click();
        await this.openMenu();
        await expect(this.page.locator('nav').getByRole('link', { name: /^login$/i })).toBeVisible();
        await expect(this.page.locator('a[href$="/logout"]')).toHaveCount(0);
    }
}

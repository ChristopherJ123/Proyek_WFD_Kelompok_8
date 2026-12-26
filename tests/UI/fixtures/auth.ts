import { test as base, expect } from '@playwright/test';
import path from 'node:path';
import { LoginPage, RegistrationPage, DashboardPage } from '../pages/auth';

export const account = { username: 'alice', email: 'alice@example.test', password: 'password' };

// Serve the real libraries referenced by the Blade layouts from the locked npm install.
const libraries = new Map([
    ['https://code.jquery.com/jquery-3.7.1.min.js', 'jquery/dist/jquery.min.js'],
    ['https://cdn.jsdelivr.net/npm/sweetalert2@11', 'sweetalert2/dist/sweetalert2.all.min.js'],
    ['https://cdn.jsdelivr.net/npm/tom-select@2.3.1/dist/js/tom-select.complete.min.js', 'tom-select/dist/js/tom-select.complete.min.js'],
    ['https://cdn.jsdelivr.net/npm/tom-select@2.3.1/dist/css/tom-select.css', 'tom-select/dist/css/tom-select.css'],
]);

export const test = base.extend<{
    login: LoginPage;
    registration: RegistrationPage;
    dashboard: DashboardPage;
}>({
    page: async ({ page }, use) => {
        for (const [url, file] of libraries) {
            await page.route(url, route => route.fulfill({
                path: path.resolve(__dirname, '../node_modules', file),
                headers: { 'access-control-allow-origin': '*' },
            }));
        }
        await use(page);
    },
    login: async ({ page }, use) => use(new LoginPage(page)),
    registration: async ({ page }, use) => use(new RegistrationPage(page)),
    dashboard: async ({ page }, use) => use(new DashboardPage(page)),
});

export { expect };

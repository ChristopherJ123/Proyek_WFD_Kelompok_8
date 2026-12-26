import { expect, type Page } from '@playwright/test';

export class TopicPage {
    constructor(readonly page: Page) {}

    get membership() { return this.page.locator('.follow-topic-button'); }
    get edit() { return this.page.locator('a[href$="/edit"][href*="/topics/"]'); }
    get description() { return this.page.locator('#description'); }

    async open(name: string) {
        await this.page.goto('/topics/' + name);
        await expect(this.page.getByText('y/' + name, { exact: true }).first()).toBeVisible();
    }

    async prepare(name: string) {
        await this.page.locator('a[href$="/topics/create"]').click();
        await this.page.locator('#name').fill(name);
        await this.page.locator('#genre').selectOption({ label: 'Education' });
        await this.description.fill('Discuss browser testing');
        await this.page.locator('input[name="rules[0][title]"]').fill('Be kind');
    }

    async submit() {
        await this.page.getByRole('button', { name: 'Create', exact: true }).click();
    }

    async create(name: string) {
        await this.prepare(name);
        await this.submit();
        await expect(this.page).toHaveURL(url => url.pathname === '/topics/' + name);
    }

    async expectError(message: RegExp) {
        await expect(this.page.getByRole('dialog')).toContainText(message);
        await expect(this.page).toHaveURL(/\/topics\/create$/);
    }

    async toggleMembership(before: string, after: string) {
        await expect(this.membership).toHaveText(before);
        await this.membership.click();
        await expect(this.membership).toHaveText(after);
        await this.page.reload();
        await expect(this.membership).toHaveText(after);
    }
}

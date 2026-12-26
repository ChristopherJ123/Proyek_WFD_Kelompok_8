import { expect, type Page } from '@playwright/test';

export class PostPage {
    constructor(readonly page: Page) {}

    get edit() { return this.page.locator('a[href*="/posts/"][href$="/edit"]'); }
    get remove() { return this.page.locator('form[action*="/posts/"]').filter({
        has: this.page.locator('input[name="_method"][value="DELETE" i]'),
    }).locator('button'); }

    async start() {
        await this.page.goto('/topics/Drawing');
        await this.page.locator('a[href$="/Drawing/posts/create"]').click();
        await expect(this.page).toHaveURL(/\/Drawing\/posts\/create$/);
    }

    async submit(title: string, body: string) {
        await this.page.locator('#title').fill(title);
        await this.page.locator('#description').fill(body);
        await this.page.getByRole('button', { name: 'Post', exact: true }).click();
    }

    async publish(title: string, body: string) {
        await this.submit(title, body);
        await expect(this.page).toHaveURL(/\/Drawing\/posts\/\d+$/);
        await expect(this.page.getByText(title, { exact: true }).first()).toBeVisible();
    }
}

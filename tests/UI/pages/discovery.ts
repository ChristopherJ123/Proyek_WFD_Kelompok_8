import { expect, type Page } from '@playwright/test';

export class FeedPage {
    constructor(readonly page: Page) {}

    get titles() { return this.page.locator('#posts a.line-clamp-2'); }

    async open(path: 'dashboard' | 'popular' | 'explore') {
        await this.page.locator('nav a[href$="/' + path + '"]').first().click();
        await expect(this.page).toHaveURL(url => url.pathname === '/' + path);
    }

    async search(term: string) {
        const input = this.page.locator('#search');
        await input.fill(term);
        await input.press('Enter');
        await this.query('search', term);
    }

    async query(key: string, value: string) {
        await expect(this.page).toHaveURL(url => url.searchParams.get(key) === value);
    }

    async sortByDate() {
        for (const sort of ['Popular', 'Date']) {
            await this.page.locator('#sortBy').click();
            await this.query('sort_by', sort);
        }
    }

    async toggleOrder(order: 'asc' | 'desc') {
        await this.page.locator('#orderBy').click();
        await this.query('order_by', order);
    }

    async nextPage() {
        await this.page.locator('#posts a[rel="next"]:visible').first().click();
        await this.query('page', '2');
    }
}

export class ProfilePage {
    constructor(readonly page: Page) {}

    get edit() { return this.page.getByRole('button', { name: 'EDIT', exact: true }); }
    get biography() { return this.page.getByText('Biography', { exact: true }).locator('+ div'); }

    async openAuthor(username: string) {
        await this.page.locator('a[href$="/profile/' + username + '"]').first().click();
        await expect(this.page).toHaveURL(url => url.pathname === '/profile/' + username);
    }

    async updateBio(bio: string) {
        await this.page.locator('nav .group > a[href$="/profile"]').click();
        await this.edit.click();
        await this.page.locator('textarea[name=bio]').fill(bio);
        await this.page.getByRole('button', { name: 'Save', exact: true }).click();
        await expect(this.biography).toHaveText(bio);
        await expect(this.biography).toBeVisible();
    }
}

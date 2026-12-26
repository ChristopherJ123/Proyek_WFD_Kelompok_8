import { expect, type Page } from '@playwright/test';

export class MessagesPage {
    constructor(readonly page: Page) {}

    get chat() { return this.page.locator('#chatBox'); }
    get contacts() { return this.page.locator('li a[href*="/messages/"]'); }

    async open() {
        await this.page.getByTitle('Direct Messages', { exact: true }).click();
        await expect(this.page).toHaveURL(/\/messages$/);
    }

    async start(name: string) {
        await this.open();
        await this.page.getByPlaceholder('Enter username').fill(name);
        await this.page.getByRole('button', { name: 'Start', exact: true }).click();
    }

    async expectChat(name: string) {
        await expect(this.page).toHaveURL(url => url.pathname === '/messages/' + name);
        await expect(this.page.locator('a[href$="/profile/' + name + '"]')).toBeVisible();
        await expect(this.chat).toBeVisible();
    }

    async send(text: string) {
        await this.page.getByPlaceholder('Type a message...').fill(text);
        await this.page.getByRole('button', { name: 'Send', exact: true }).click();
    }
}

export class NotificationsPage {
    constructor(readonly page: Page) {}

    async open() {
        await this.page.getByTitle('Notifications', { exact: true }).click();
        await expect(this.page).toHaveURL(/\/notifications$/);
        await expect(this.page.getByText('Your Notifications', { exact: true })).toBeVisible();
    }

    card(text: string) {
        return this.page.locator('div.border-l-4').filter({ hasText: text });
    }

    async follow(text: string, event: RegExp) {
        const card = this.card(text);
        await expect(card).toContainText(event);
        await card.getByRole('link').click();
    }

    async expectRead(text: string) {
        await this.open();
        await expect(this.card(text)).toHaveCount(0);
    }
}

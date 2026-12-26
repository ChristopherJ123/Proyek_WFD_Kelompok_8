import { expect, type Page } from '@playwright/test';
import { DiscussionPage } from './discussion';

export class ModerationPage extends DiscussionPage {
    get dialog() { return this.page.getByRole('dialog'); }

    async postMenu() {
        await this.page.locator('#post-options-toggle').click();
        await expect(this.page.locator('#post-options-menu')).toBeVisible();
    }

    async confirm(action: string, reason?: string) {
        if (reason !== undefined) await this.dialog.getByRole('textbox').fill(reason);
        await this.dialog.getByRole('button', { name: action, exact: true }).click();
    }

    async report(target: 'post' | 'comment', reason: string) {
        if (target === 'post') {
            await this.postMenu();
            await this.page.locator('.report-post-btn').click();
        } else {
            await this.row('First suggestion').getByTitle('Report Comment').click();
        }
        await this.confirm('Report', reason);
    }

    async ban(username: string) {
        const row = this.row('Comment by ' + username);
        await row.locator('.ban-user-btn').click();
        await this.confirm('Ban', 'Repeated spam');
        await expect(this.dialog).toContainText('User has been banned from this topic.');
        await this.page.reload();
        await expect(row.locator('.unban-from-topic-btn')).toBeVisible();
        await expect(row).toContainText('User has been banned from this topic');
    }
}

export class AdminPage {
    constructor(readonly page: Page) {}

    get username() { return this.page.locator('form[action$="/admins"] input[name=username]'); }
    get dialog() { return this.page.getByRole('dialog'); }

    row(username: string) {
        return this.page.locator('form[action*="/admins/"]').filter({
            has: this.page.getByText(username, { exact: true }),
        });
    }

    async open() {
        await this.page.goto('/admin-dashboard');
        await expect(this.username).toBeVisible();
    }

    async promote(username: string) {
        await this.username.fill(username);
        await this.username.press('Enter');
    }
}

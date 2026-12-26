import { expect, type Page } from '@playwright/test';

export class DiscussionPage {
    constructor(readonly page: Page) {}

    async open(topic = 'Books', title = 'Reading list') {
        await this.page.goto('/topics/' + topic);
        await this.page.locator('a.line-clamp-2').filter({ hasText: title }).click();
        await expect(this.page).toHaveURL(/\/posts\/\d+$/);
        await expect(this.page.locator('#message')).toBeVisible();
    }

    // The message, reply form and moderation actions share the outer comment row.
    row(message: string) {
        return this.page.getByText(message, { exact: true }).locator('../../..');
    }

    async comment(message: string, parent?: string) {
        if (parent) await this.row(parent).locator('.comment-reply-button').click();
        const input = parent ? this.row(parent).locator('.comment-reply-form input[name=message]')
            : this.page.locator('#message');
        await input.fill(message);
        await input.press('Enter');
    }

    votes(comment?: string) {
        const scope = comment ? this.row(comment) : this.page;
        const prefix = comment ? '' : '-null';
        return {
            up: scope.locator('button[id$="' + prefix + '-upvote"]'),
            down: scope.locator('button[id$="' + prefix + '-downvote"]'),
            counts: scope.locator('div[id^="post-"][id$="' + prefix + '-upvote"], div[id^="post-"][id$="' + prefix + '-downvote"]'),
        };
    }

    async accept(message: string) {
        await this.row(message).getByTitle('Marked As Answer').click();
        await expect(this.row(message).getByText('✓ Marked as Answer')).toBeVisible();
        await this.page.reload();
        await expect(this.page.getByText('✓ Marked as Answer')).toHaveCount(1);
        await expect(this.row(message).getByText('✓ Marked as Answer')).toBeVisible();
    }
}

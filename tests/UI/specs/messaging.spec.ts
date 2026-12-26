import { test as base, expect } from '../fixtures/auth';
import { MessagesPage, NotificationsPage } from '../pages/messaging';
import { DiscussionPage } from '../pages/discussion';

const test = base.extend<{
    signIn: (name: string) => Promise<void>;
    messages: MessagesPage;
    alerts: NotificationsPage;
}>({
    signIn: async ({ login, page }, use) => {
        await use(async name => {
            await login.signIn(name, 'password');
            await expect(page).toHaveURL(/\/dashboard$/);
        });
    },
    messages: async ({ page }, use) => use(new MessagesPage(page)),
    alerts: async ({ page }, use) => use(new NotificationsPage(page)),
});

test('UI-DM-01 Show an empty conversation list', async ({ signIn, messages, page }) => {
    await signIn('quiet');
    await messages.open();
    await expect(page.getByText("You haven't messaged anyone yet.")).toBeVisible();
    await expect(messages.contacts).toHaveCount(0);
});

test('UI-DM-02 Start a conversation with another member', async ({ signIn, messages }) => {
    await signIn('quiet');
    await messages.start('writer');
    await messages.expectChat('writer');
    await expect(messages.chat).toBeEmpty();
});

test('UI-DM-03 Reject self messaging', async ({ signIn, messages, page }) => {
    await signIn('quiet');
    await messages.start('quiet');
    await expect(page.getByText('You cannot message yourself.')).toBeVisible();
    await expect(page).toHaveURL(/\/messages(?:\?.*)?$/);
});

test('UI-DM-04 Reject an unknown username', async ({ signIn, messages, page }) => {
    await signIn('quiet');
    await messages.start('absentuser');
    await expect(page.getByRole('dialog')).toContainText(/username.*invalid/i);
    await expect(messages.chat).toHaveCount(0);
});

test('UI-DM-05 Send, read, reply and verify the read receipt', async ({ signIn, messages, page }) => {
    await signIn('writer');
    await messages.start('recipient');
    await messages.send('Ready for review?');
    const outgoing = messages.chat.locator('.text-right').filter({ hasText: 'Ready for review?' });
    await expect(outgoing).toContainText('Sent');
    await page.goto('/logout');
    await signIn('recipient');
    await messages.start('writer');
    await expect(messages.chat.locator('.text-left')).toContainText('Ready for review?');
    await expect(messages.chat).not.toContainText('Second conversation');
    await messages.send('Ready now');
    await expect(messages.chat.locator('.text-right')).toContainText('Ready now');
    await page.goto('/logout');
    await signIn('writer');
    await messages.start('recipient');
    await expect(outgoing).toContainText('Seen');
    await expect(messages.chat.locator('.text-left')).toContainText('Ready now');
});

test('UI-DM-06 Reject a whitespace-only message', async ({ signIn, messages, page }) => {
    await signIn('quiet');
    await messages.start('recipient');
    await messages.expectChat('recipient');
    let warning = '';
    page.once('dialog', async dialog => {
        warning = dialog.message();
        await dialog.accept();
    });
    await messages.send('   ');
    expect(warning).toBe('You cannot send an empty message.');
    await page.reload();
    await expect(messages.chat).toBeEmpty();
});

test('UI-DM-07 List each contact once, most recent first', async ({ signIn, messages }) => {
    await signIn('inbox');
    await messages.open();
    await expect(messages.contacts).toHaveText(['writer', 'recipient']);
});

test('UI-DM-08 Reopen a saved conversation from the list', async ({ signIn, messages }) => {
    await signIn('inbox');
    await messages.open();
    await messages.contacts.filter({ hasText: 'writer' }).click();
    await messages.expectChat('writer');
    await expect(messages.chat.locator(':scope > div > .inline-block')).toHaveText(['Earlier note', 'Latest note']);
});

test('UI-NOTIF-01 Show an empty notification list', async ({ signIn, alerts, page }) => {
    await signIn('quiet');
    await alerts.open();
    await expect(page.getByText('No notifications')).toBeVisible();
});

test('UI-NOTIF-02 Open a DM and clear its notification', async ({ signIn, alerts, messages }) => {
    await signIn('listener');
    await alerts.open();
    await alerts.follow('Meeting tomorrow', /writer sent you a direct message/i);
    await messages.expectChat('writer');
    await expect(messages.chat).toContainText('Meeting tomorrow');
    await alerts.expectRead('Meeting tomorrow');
});

for (const [id, account, text, event] of [
    ['03', 'bob', 'Which brush works?', /painter commented on your post/i],
    ['04', 'painter', 'Try a round brush', /writer replied to your comment/i],
    ['05', 'sketcher', 'Use charcoal', /marked your comment as answer/i],
    ['06', 'bob', 'Art lesson 5', /writer\s+up voted\s+your post/i],
] as const) {
    test('UI-NOTIF-' + id + ' Open and clear ' + text, async ({ signIn, alerts, page }) => {
        await signIn(account);
        await alerts.open();
        await alerts.follow(text, event);
        await expect(page).toHaveURL(/\/topics\/Drawing\/posts\/\d+$/);
        await expect(page.getByText('Art lesson 5', { exact: true }).first()).toBeVisible();
        await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
        await alerts.expectRead(text);
    });
}

test('UI-NOTIF-07 Identify the post author who accepted the answer', async ({ signIn, alerts, page }) => {
    await signIn('bob');
    const discussion = new DiscussionPage(page);
    await discussion.open('Drawing', 'Art lesson 6');
    await discussion.accept('Use soft pastels');
    await page.goto('/logout');
    await signIn('artist');
    await alerts.open();
    await expect(alerts.card('Use soft pastels')).toContainText(/bob marked your comment as answer/i);
});

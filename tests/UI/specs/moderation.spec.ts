import { test as base, expect } from '../fixtures/auth';
import { AdminPage, ModerationPage } from '../pages/moderation';

const test = base.extend<{ actor: string; forum: ModerationPage; admin: AdminPage }>({
    actor: ['reporter', { option: true }],
    forum: async ({ actor, page, login }, use) => {
        await login.signIn(actor, 'password');
        await expect(page).toHaveURL(/\/dashboard$/);
        const forum = new ModerationPage(page);
        await forum.open();
        await use(forum);
    },
    admin: async ({ login, page }, use) => {
        await login.signIn('operator', 'password');
        await expect(page).toHaveURL(/\/dashboard$/);
        const admin = new AdminPage(page);
        await admin.open();
        await use(admin);
    },
});

test('UI-REPORT-01 Report a post', async ({ forum }) => {
    await forum.report('post', 'Misleading information');
    await expect(forum.dialog).toContainText('Post reported successfully.');
});

test('UI-REPORT-02 Report a comment', async ({ forum }) => {
    await forum.report('comment', 'Off topic');
    await expect(forum.dialog).toContainText('Comment has been reported.');
});

test('UI-REPORT-03 Require a reason for reporting', async ({ forum }) => {
    await forum.report('post', '');
    await expect(forum.dialog).toContainText('You must provide a reason!');
});

test.describe('Repeat reports from the same account', () => {
    test.use({ actor: 'alice' });

    for (const target of ['post', 'comment'] as const) {
        const id = target === 'post' ? '04' : '05';
        test('UI-REPORT-' + id + ' Reject duplicate ' + target + ' reports', async ({ forum, page }) => {
            await forum.report(target, 'Spam');
            await expect(forum.dialog.getByRole('heading')).toHaveText('Reported');
            await page.reload();
            await forum.report(target, 'Spam again');
            await expect(forum.dialog).toContainText('You have already reported this ' + target + '.');
        });
    }
});

test('UI-MOD-01 Members have no ban or unban controls', async ({ forum, page }) => {
    await forum.postMenu();
    await expect(page.locator('.report-post-btn')).toBeVisible();
    await expect(page.locator('.ban-from-topic-btn, .ban-user-btn, .unban-from-topic-btn')).toHaveCount(0);
});

test.describe('Topic moderator', () => {
    test.use({ actor: 'reviewer' });

    test('UI-MOD-02 Require a reason for banning a post author', async ({ forum, page }) => {
        await forum.postMenu();
        await page.locator('.ban-from-topic-btn').click();
        await forum.confirm('Ban', '');
        await expect(forum.dialog).toContainText('Reason is required.');
    });

    test('UI-MOD-03 A blocked member cannot comment in this topic', async ({ forum, page, login }) => {
        const url = page.url();
        await forum.ban('visitor');
        await page.goto('/logout');
        await login.signIn('visitor', 'password');
        await expect(page).toHaveURL(/\/dashboard$/);
        await page.goto(url);
        await expect(page.getByText('You are banned from commenting in this topic.')).toBeVisible();
        await expect(page.locator('#message')).toHaveCount(0);
        await forum.open('Testing', 'Keyboard shortcuts');
        await expect(page.locator('#message')).toBeEnabled();
    });

    test('UI-MOD-04 Restore membership permissions after a ban', async ({ forum, page }) => {
        await forum.ban('appeal');
        const row = forum.row('Comment by appeal');
        await row.locator('.unban-from-topic-btn').click();
        await forum.confirm('Yes, unban');
        await expect(forum.dialog).toContainText('User has been unbanned from the topic.');
        await page.reload();
        await expect(row.locator('.ban-user-btn')).toBeVisible();
        await expect(row).not.toContainText('User has been banned from this topic');
    });
});

test.describe('Global administrator', () => {
    test.use({ actor: 'operator' });

    test('UI-MOD-05 An admin outside the moderator list can ban a commenter', async ({ forum }) => {
        await forum.ban('flagged');
    });
});

test('UI-ADMIN-01 Deny dashboard access to a member', async ({ login, page }) => {
    await login.signIn('reporter', 'password');
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto('/admin-dashboard');
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('dialog')).toContainText('You are not an admin!');
});

test('UI-ADMIN-02 List administrators but exclude ordinary users', async ({ admin }) => {
    await expect(admin.row('operator')).toContainText('operator@example.test');
    await expect(admin.row('reporter')).toHaveCount(0);
});

test('UI-ADMIN-03 Promote an existing member', async ({ admin, page }) => {
    await expect(admin.row('candidate')).toHaveCount(0);
    await admin.promote('candidate');
    await expect(admin.dialog).toContainText('User has been set to admin.');
    await page.reload();
    await expect(admin.row('candidate')).toContainText('candidate@example.test');
});

test('UI-ADMIN-04 Reject an unknown username', async ({ admin, page }) => {
    const count = await page.locator('form[action*="/admins/"]').count();
    await admin.promote('missing-member');
    await expect(admin.dialog).toContainText('User is not found.');
    await page.reload();
    await expect(page.locator('form[action*="/admins/"]')).toHaveCount(count);
});

test('UI-ADMIN-05 Remove an administrator and revoke access', async ({ admin, login, page }) => {
    await admin.row('retiring').getByRole('button').click();
    await expect(admin.dialog).toContainText('User has been removed of admin.');
    await page.reload();
    await expect(admin.row('retiring')).toHaveCount(0);
    await page.goto('/logout');
    await login.signIn('retiring', 'password');
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto('/admin-dashboard');
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('dialog')).toContainText('You are not an admin!');
});

import { test as base, expect } from '../fixtures/auth';
import { TopicPage } from '../pages/topic';

const test = base.extend<{ topic: TopicPage }>({
    topic: async ({ page, login }, use) => {
        await login.signIn('bob', 'password');
        await expect(page).toHaveURL(/\/dashboard$/);
        await use(new TopicPage(page));
    },
});

test('UI-TOPIC-01 Open a topic as a non-owner', async ({ topic, page }) => {
    await topic.open('Books');
    await expect(page.getByText('Reading list', { exact: true }).first()).toBeVisible();
    await expect(topic.edit).toHaveCount(0);
    await expect(page.locator('form[action$="/topics/Books"] button')).toHaveCount(0);
});

test('UI-TOPIC-02 Create a topic and automatically join it', async ({ topic, page }) => {
    await topic.create('BrowserClub');
    await expect(page.getByText('Discuss browser testing', { exact: true })).toBeVisible();
    await expect(topic.membership).toHaveText('Joined');
    await expect(topic.edit).toBeVisible();
});

test('UI-TOPIC-03 Reject an existing topic name', async ({ topic }) => {
    await topic.prepare('Testing');
    await topic.submit();
    await topic.expectError(/name.*already.*taken/i);
});

test('UI-TOPIC-04 Reject unsupported punctuation', async ({ topic }) => {
    await topic.prepare('Invalid!');
    await topic.submit();
    await topic.expectError(/topic name may only contain/i);
});

test('UI-TOPIC-05 Require a description', async ({ topic }) => {
    await topic.prepare('NoDescription');
    await topic.description.clear();
    await topic.submit();
    await topic.expectError(/description.*required/i);
});

test('UI-TOPIC-06 Save two rules in display order', async ({ topic, page }) => {
    await topic.prepare('ClubRules');
    await page.locator('#add-rule').click();
    await page.locator('input[name="rules[1][title]"]').fill('Stay on topic');
    await topic.submit();
    await expect(page).toHaveURL(/\/topics\/ClubRules$/);
    await page.reload();
    await expect(page.getByText(/^(Be kind|Stay on topic)$/)).toHaveText(['Be kind', 'Stay on topic']);
});

test('UI-TOPIC-07 Join a topic and see its post on Home', async ({ topic, page }) => {
    await topic.open('Books');
    await topic.toggleMembership('Join', 'Joined');
    await page.goto('/dashboard');
    await expect(page.locator('#posts')).toContainText('Reading list');
});

test('UI-TOPIC-08 Leave a topic and remove its posts from Home', async ({ topic, page }) => {
    await topic.open('Testing');
    await topic.toggleMembership('Join', 'Joined');
    await topic.toggleMembership('Joined', 'Join');
    await page.goto('/dashboard');
    await expect(page.locator('#posts')).toBeVisible();
    await expect(page.locator('#posts')).not.toContainText('Browser basics');
});

test('UI-TOPIC-09 Owner edits a topic description', async ({ topic, page }) => {
    await topic.create('EditClub');
    await topic.edit.click();
    await topic.description.fill('Updated club description');
    await topic.submit();
    await expect(page).toHaveURL(/\/topics\/EditClub$/);
    await page.reload();
    await expect(page.getByText('Updated club description', { exact: true })).toBeVisible();
});

test('UI-TOPIC-10 Owner deletes a topic', async ({ topic, page }) => {
    await topic.create('DeleteClub');
    await page.locator('form[action$="/topics/DeleteClub"] button').click();
    await expect(page).toHaveURL(/\/dashboard$/);
    const response = await page.goto('/topics/DeleteClub');
    expect(response?.status()).toBe(404);
});

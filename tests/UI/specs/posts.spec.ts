import { test, expect } from '../fixtures/auth';
import { PostPage } from '../pages/post';

test.describe('Post editor', () => {
    let post: PostPage;

    test.beforeEach(async ({ page, login }) => {
        await login.signIn('bob', 'password');
        await expect(page).toHaveURL(/\/dashboard$/);
        post = new PostPage(page);
        await post.start();
    });

    test('UI-POST-01 Publish a post and reload its detail page', async ({ page }) => {
        await post.publish('Pencil basics', 'Use a soft pencil');
        await page.reload();
        await expect(page.getByText('Use a soft pencil', { exact: true })).toBeVisible();
        await expect(post.edit).toBeVisible();
    });

    test('UI-POST-02 Reject missing title', async ({ page }) => {
        await post.submit('', 'An untitled drawing');
        await expect(page.getByRole('dialog')).toContainText(/title.*required/i);
        await expect(page).toHaveURL(/\/posts\/create$/);
    });

    test('UI-POST-03 Publish without the body marked optional', async ({ page }) => {
        await expect(page.locator('#description')).toHaveAttribute('placeholder', /optional/i);
        await post.publish('Sketch prompt', '');
    });

    test('UI-POST-04 Author edits title and body', async ({ page }) => {
        await post.publish('First draft', 'Initial notes');
        const url = page.url();
        await post.edit.click();
        await post.submit('Final sketch', 'Finished notes');
        await expect(page).toHaveURL(url);
        await page.reload();
        await expect(page.getByText('Final sketch', { exact: true }).first()).toBeVisible();
        await expect(page.getByText('Finished notes', { exact: true })).toBeVisible();
    });

    test('UI-POST-05 Author deletes a post', async ({ page }) => {
        await post.publish('Disposable draft', 'Delete this sketch');
        const url = page.url();
        await post.remove.click();
        await expect(page).toHaveURL(/\/topics\/Drawing$/);
        expect((await page.goto(url))?.status()).toBe(404);
    });
});

test('UI-POST-06 Another member cannot see author controls', async ({ page, login }) => {
    await login.signIn('reader', 'password');
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.locator('#posts a.line-clamp-2').filter({ hasText: 'Browser basics' }).click();
    await expect(page).toHaveURL(/\/Testing\/posts\/\d+$/);
    const post = new PostPage(page);
    await expect(post.edit).toHaveCount(0);
    await expect(post.remove).toHaveCount(0);
});

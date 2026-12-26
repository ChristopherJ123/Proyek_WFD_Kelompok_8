import { test as base, expect } from '../fixtures/auth';
import { DiscussionPage } from '../pages/discussion';
import { TopicPage } from '../pages/topic';

const test = base.extend<{ member: string; discussion: DiscussionPage }>({
    member: ['alice', { option: true }],
    discussion: async ({ page, login, member }, use) => {
        if (member) {
            await login.signIn(member, 'password');
            await expect(page).toHaveURL(/\/dashboard$/);
        }
        await use(new DiscussionPage(page));
    },
});

test('UI-COM-01 Publish a comment and reopen the post', async ({ discussion, page }) => {
    await discussion.open();
    await discussion.comment('Recommend another book');
    await expect(page.getByText('Recommend another book')).toBeVisible();
    await discussion.open();
    await expect(page.getByText('Recommend another book')).toBeVisible();
});

test('UI-COM-02 Reject a blank comment', async ({ discussion, page }) => {
    await discussion.open();
    await discussion.comment('   ');
    await expect(page.getByRole('dialog')).toContainText(/message.*required/i);
});

test('UI-COM-03 Reply under the selected comment', async ({ discussion }) => {
    await discussion.open();
    await discussion.comment('Thanks for this idea', 'First suggestion');
    const reply = discussion.row('First suggestion').locator('xpath=following-sibling::*[1]');
    await expect(reply).toContainText('Thanks for this idea');
    await discussion.open();
    await expect(reply).toContainText('Thanks for this idea');
    await expect(reply.locator(':scope > .size-12')).toBeVisible();
});

test('UI-COM-04 Delete only my own comment', async ({ discussion, page }) => {
    await discussion.open();
    await discussion.comment('Temporary opinion');
    await discussion.row('Temporary opinion').locator('form:has(input[value="delete" i]) button').click();
    await expect(page).toHaveURL(/\/posts\/\d+$/);
    await page.reload();
    await expect(page.getByText('First suggestion')).toBeVisible();
    await expect(page.getByText('Temporary opinion')).toHaveCount(0);
});

test('UI-VOTE-01 Upvote a post and persist the count', async ({ discussion, page }) => {
    await discussion.open('Testing', 'Keyboard shortcuts');
    const votes = discussion.votes();
    await expect(votes.counts).toHaveText(['0', '0']);
    await votes.up.click();
    await expect(votes.counts).toHaveText(['1', '0']);
    await page.reload();
    await expect(votes.counts).toHaveText(['1', '0']);
    await votes.up.click();
    await expect(votes.counts).toHaveText(['0', '0']);
});

test('UI-VOTE-02 Switch a post downvote to upvote and withdraw it', async ({ discussion, page }) => {
    await discussion.open();
    const votes = discussion.votes();
    await votes.down.click();
    await expect(votes.counts).toHaveText(['0', '1']);
    await votes.up.click();
    await expect(votes.counts).toHaveText(['1', '0']);
    await votes.up.click();
    await expect(votes.counts).toHaveText(['0', '0']);
    await page.reload();
    await expect(votes.counts).toHaveText(['0', '0']);
});

test('UI-VOTE-03 A comment upvote leaves the post and sibling unchanged', async ({ discussion, page }) => {
    await discussion.open();
    const votes = discussion.votes('First suggestion');
    await votes.up.click();
    await expect(votes.counts).toHaveText(['1', '0']);
    await page.reload();
    await expect(votes.counts).toHaveText(['1', '0']);
    await expect(discussion.votes('Second suggestion').counts).toHaveText(['0', '0']);
    await expect(discussion.votes().counts).toHaveText(['0', '0']);
});

test('UI-VOTE-04 Switch and remove a comment vote', async ({ discussion, page }) => {
    await discussion.open('Testing', 'Keyboard shortcuts');
    const votes = discussion.votes('Second suggestion');
    await votes.up.click();
    await expect(votes.counts).toHaveText(['1', '0']);
    await votes.down.click();
    await expect(votes.counts).toHaveText(['0', '1']);
    await votes.down.click();
    await expect(votes.counts).toHaveText(['0', '0']);
    await page.reload();
    await expect(votes.counts).toHaveText(['0', '0']);
});

test('UI-ANSWER-01 A non-author cannot select an answer', async ({ discussion, page }) => {
    await discussion.open();
    await expect(page.getByText('First suggestion')).toBeVisible();
    await expect(page.getByTitle('Marked As Answer')).toHaveCount(0);
});

test.describe('Post author', () => {
    test.use({ member: 'bob' });

    test('UI-ANSWER-02 Accept one answer', async ({ discussion, page }) => {
        await discussion.open();
        await expect(page.getByText('✓ Marked as Answer')).toHaveCount(0);
        await discussion.accept('First suggestion');
    });

    test('UI-ANSWER-03 Replace the previously accepted answer', async ({ discussion }) => {
        await discussion.open('Testing', 'Keyboard shortcuts');
        await expect(discussion.row('First suggestion').getByText('✓ Marked as Answer')).toBeVisible();
        await discussion.accept('Second suggestion');
    });
});

test.describe('Guest', () => {
    test.use({ member: '' });

    test('UI-COM-05 Guests see a disabled comment box', async ({ discussion, page }) => {
        await discussion.open();
        await expect(page.locator('#message')).toBeDisabled();
    });

    test('UI-VOTE-05 Guests must sign in to vote', async ({ discussion, page }) => {
        await discussion.open();
        await discussion.votes().up.click();
        await expect(page.getByRole('dialog')).toContainText(/logged in to vote/i);
    });
});

for (const follow of [true, false]) {
    test(follow ? 'UI-FOLLOW-01 Follow via bell' : 'UI-FOLLOW-02 Unfollow via bell', async ({ login, page }) => {
        await login.signIn('alice', 'password');
        await expect(page).toHaveURL(/\/dashboard$/);
        const topic = new TopicPage(page);
        await topic.open(follow ? 'Books' : 'Testing');
        if (!follow) await topic.toggleMembership('Join', 'Joined');
        const status = follow ? 'Joined' : 'Join';
        const icon = page.locator(follow ? '#bell .following' : '#bell .not-following');
        await page.locator('#bell').click();
        await expect(topic.membership).toHaveText(status);
        await page.reload();
        await expect(topic.membership).toHaveText(status);
        await expect(icon).toBeAttached();
    });
}

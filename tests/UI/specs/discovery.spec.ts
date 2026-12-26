import { test, expect } from '../fixtures/discovery';

const byVotes = ['Browser basics', 'Testing forms', 'Keyboard shortcuts'];
const newest = [...byVotes].reverse();

test('UI-NAV-01 Home shows only followed topics', async ({ feed }) => {
    await feed.open('popular');
    await feed.open('dashboard');
    await expect(feed.titles).toHaveText(byVotes);
});

test('UI-NAV-02 Popular includes unfollowed topics in preferred genres', async ({ feed }) => {
    await feed.open('popular');
    await expect(feed.titles).toHaveCount(4);
    expect((await feed.titles.allInnerTexts()).sort()).toEqual([...byVotes, 'Reading list'].sort());
});

test('UI-NAV-03 Explore includes other genres', async ({ feed }) => {
    await feed.open('explore');
    await expect(feed.titles).toHaveCount(20);
    await expect(feed.titles.filter({ hasText: 'Art lesson' }).first()).toBeVisible();
});

test('UI-NAV-04 Search finds a matching post', async ({ feed }) => {
    await feed.search('Browser');
    await expect(feed.titles).toHaveText(['Browser basics']);
});

test('UI-NAV-05 Unmatched search clears the feed', async ({ feed, page }) => {
    await feed.search('absent98765');
    await expect(page.locator('#posts')).toBeVisible();
    await expect(feed.titles).toHaveCount(0);
});

test('UI-NAV-06 Change sorting from Best through Popular to Date', async ({ feed }) => {
    await expect(feed.titles).toHaveText(byVotes);
    await feed.sortByDate();
    await expect(feed.titles).toHaveText(newest);
});

test('UI-NAV-07 Reverse date order and restore it', async ({ feed }) => {
    await feed.sortByDate();
    await feed.toggleOrder('asc');
    await expect(feed.titles).toHaveText(byVotes);
    await feed.toggleOrder('desc');
    await expect(feed.titles).toHaveText(newest);
});

test('UI-NAV-08 Next page retains date sorting and shows the remaining post', async ({ feed }) => {
    await feed.open('explore');
    await feed.sortByDate();
    await expect(feed.titles).toHaveCount(20);
    await expect(feed.titles.first()).toHaveText('Art lesson 21');
    await expect(feed.titles.last()).toHaveText('Testing forms');
    await feed.nextPage();
    await expect(feed.page.locator('#sortBy')).toHaveText('Date');
    await expect(feed.titles).toHaveText(['Browser basics']);
});

test('UI-PROF-01 Visit a post author’s read-only profile', async ({ feed, profile, page }) => {
    await feed.titles.filter({ hasText: 'Browser basics' }).click();
    await profile.openAuthor('bob');
    await expect(profile.biography).toHaveText('Writing about browsers');
    await expect(profile.biography).toBeVisible();
    await expect(profile.edit).toHaveCount(0);
});

test('UI-PROF-02 Save a biography and reload the profile', async ({ feed, profile }) => {
    const bio = 'Exploring browser automation';
    await profile.updateBio(bio);
    await feed.page.reload();
    await expect(profile.biography).toHaveText(bio);
    await expect(profile.biography).toBeVisible();
});

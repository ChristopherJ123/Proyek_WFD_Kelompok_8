import { test as base, expect } from './auth';
import { FeedPage, ProfilePage } from '../pages/discovery';

export const test = base.extend<{ feed: FeedPage; profile: ProfilePage }>({
    feed: async ({ login, page }, use) => {
        await login.signIn('reader', 'password');
        await expect(page).toHaveURL(/\/dashboard$/);
        await use(new FeedPage(page));
    },
    profile: async ({ page }, use) => use(new ProfilePage(page)),
});

export { expect };

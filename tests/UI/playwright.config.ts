import { defineConfig } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(__dirname, '../..');
const reports = path.join(root, 'reports/playwright');
const baseURL = 'http://127.0.0.1:8791';
const modules = execFileSync('php', ['-m'], { encoding: 'utf8' });
const php = /^pdo_sqlite$/mi.test(modules) ? 'php' : 'php -d extension=pdo_sqlite';

export default defineConfig({
    testDir: './specs',
    workers: 1,
    retries: 0,
    timeout: 30_000,
    outputDir: path.join(reports, 'test-results'),
    reporter: [
        ['list'],
        ['html', { outputFolder: path.join(reports, 'html'), open: 'never' }],
        ['junit', { outputFile: path.join(reports, 'junit.xml') }],
        ['json', { outputFile: path.join(reports, 'results.json') }],
    ],
    use: {
        actionTimeout: 7000,
        baseURL,
        viewport: { width: 1440, height: 960 },
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
        trace: 'retain-on-failure',
    },
    projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
    webServer: {
        cwd: root,
        command: [
            'node node_modules/vite/bin/vite.js build --outDir public/build/ui-tests --base /build/ui-tests/',
            `${php} tests/UI/support/server.php`,
            `${php} -S 127.0.0.1:8791 -t public tests/UI/support/server.php`,
        ].join(' && '),
        url: baseURL + '/login',
        reuseExistingServer: false,
        env: {
            UI_RUN: randomBytes(12).toString('hex'),
            APP_KEY: 'base64:' + randomBytes(32).toString('base64'),
            APP_URL: baseURL,
        },
    },
});

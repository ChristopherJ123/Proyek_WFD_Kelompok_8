const js = require('@eslint/js');
const globals = require('globals');
const ts = require('typescript-eslint');

module.exports = [
    js.configs.recommended,
    { files: ['resources/js/**/*.js'], languageOptions: { globals: globals.browser } },
    { files: ['*.config.js', '**/*.cjs'], languageOptions: { globals: globals.node } },
    {
        files: ['tests/Performance/**/*.js'],
        languageOptions: { globals: {
            __ENV: 'readonly', __VU: 'readonly', __ITER: 'readonly',
            open: 'readonly', console: 'readonly',
        } },
    },
    ...ts.configs.recommended.map(config => ({ ...config, files: ['**/*.ts'] })),
];

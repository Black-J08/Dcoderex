const { defineConfig } = require('@vscode/test-cli');
const path = require('path');

module.exports = defineConfig([
    {
        label: 'unitTests',
        files: 'out/test/unit/**/*.test.js',
        version: 'stable',
    },
    {
        label: 'integrationTests',
        files: 'out/test/integration/**/*.test.js',
        workspaceFolder: './test/fixtures/workspace',
        launchArgs: ['--disable-extensions', '--profile-temp'],
    }
]);
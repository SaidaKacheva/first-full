import js from '@eslint/js';
import vitest from '@vitest/eslint-plugin';
import prettier from 'eslint-config-prettier';
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import { importX } from 'eslint-plugin-import-x';
import playwright from 'eslint-plugin-playwright';
import testingLibrary from 'eslint-plugin-testing-library';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const WEB_FILES = ['apps/web/**/*.{ts,tsx}'];
const UNIT_TEST_FILES = ['**/*.test.{ts,tsx}'];

export default defineConfig(
  globalIgnores([
    '**/node_modules/',
    '**/dist/',
    '**/coverage/',
    '**/.next/',
    '**/next-env.d.ts',
    '**/playwright-report/',
    '**/test-results/',
    'apps/api/src/generated/',
    // Claude Code session worktrees: full copies of this repository.
    '.claude/worktrees/',
  ]),

  // Base rules for every TypeScript file in the monorepo.
  {
    files: ['**/*.{ts,tsx,mts,cts}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      importX.flatConfigs.recommended,
      importX.flatConfigs.typescript,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
      globals: { ...globals.node },
    },
    settings: {
      'import-x/resolver-next': [
        createTypeScriptImportResolver({
          alwaysTryTypes: true,
          project: ['apps/*/tsconfig.json', 'packages/*/tsconfig.json'],
          noWarnOnMultipleProjects: true,
        }),
      ],
    },
    rules: {
      eqeqeq: ['error', 'always'],
      'no-console': 'error',
      'prefer-const': 'error',
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'import-x/no-default-export': 'error',
      'import-x/no-cycle': 'error',
      'import-x/no-duplicates': ['error', { 'prefer-inline': true }],
      'import-x/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          pathGroups: [{ pattern: '@/**', group: 'internal' }],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
    },
  },

  // Plain JS/MJS config files are not part of any tsconfig.
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [js.configs.recommended, tseslint.configs.disableTypeChecked],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-unused-vars': ['error', { ignoreRestSiblings: true }] },
  },

  // Frameworks and tools that require default exports.
  {
    files: [
      '**/*.config.{ts,mjs}',
      'apps/web/src/app/**/{page,layout,loading,error,not-found,global-error,template,default}.tsx',
      'apps/api/tests/integration/globalSetup.ts',
    ],
    rules: {
      'import-x/no-default-export': 'off',
      // Framework hooks such as Next's `async rewrites()` are async by contract.
      '@typescript-eslint/require-await': 'off',
    },
  },

  // Next.js, React, React Hooks and jsx-a11y rules: web app only.
  // Next's own parser is dropped so typescript-eslint's type-aware parser (set above) stays in use.
  ...nextCoreWebVitals
    .filter((config) => config.name !== 'next/typescript')
    .map(({ languageOptions: { parser: _parser, ...languageOptions } = {}, ...config }) => ({
      ...config,
      languageOptions,
      files: WEB_FILES,
    })),
  {
    files: WEB_FILES,
    languageOptions: { globals: { ...globals.browser } },
    settings: { next: { rootDir: 'apps/web' } },
    rules: {
      // React escapes rendered text; raw HTML injection is the main XSS hole, so it is banned.
      'react/no-danger': 'error',
      // Native WebView shells do not support these reliably; see CLAUDE.md "WebView compatibility".
      'no-alert': 'error',
      'no-restricted-properties': [
        'error',
        {
          object: 'window',
          property: 'open',
          message:
            'Use openExternalUrl() from @/lib/platform/platform (WebViews ignore window.open).',
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='target'][value.value='_blank']",
          message:
            'Use openExternalUrl() from @/lib/platform/platform (WebViews ignore target="_blank").',
        },
        {
          selector: "JSXAttribute[name.name='download']",
          message: 'File downloads via <a download> do not work inside WebViews.',
        },
      ],
    },
  },

  // Unit tests (Vitest) for every package.
  {
    files: UNIT_TEST_FILES,
    extends: [vitest.configs.recommended],
    rules: {
      'vitest/no-focused-tests': 'error',
      // Supertest's `.expect(status)` is an assertion too.
      'vitest/expect-expect': ['error', { assertFunctionNames: ['expect', 'request.**.expect'] }],
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
    },
  },
  {
    files: ['apps/web/**/*.test.tsx'],
    extends: [testingLibrary.configs['flat/react']],
  },

  // E2E tests (Playwright).
  {
    files: ['apps/web/e2e/**/*.ts'],
    extends: [playwright.configs['flat/recommended']],
  },

  // Must stay last: turns off rules that conflict with Prettier formatting.
  prettier,
);

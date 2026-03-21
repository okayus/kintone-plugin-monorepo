import path from 'node:path';
import { fileURLToPath } from 'node:url';

import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import importPlugin from 'eslint-plugin-import';
import prettierConfig from 'eslint-config-prettier';

import domainPlugin from '@kintone-plugin/eslint-plugin-domain';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * 共通設定 - 各パッケージからimportして使用
 * @cybozu/eslint-config/presets/react-typescript-prettier の代替
 */
export const baseConfig = tseslint.config(
  // ESLint recommended
  js.configs.recommended,

  // TypeScript ESLint recommended
  ...tseslint.configs.recommended,
  ...tseslint.configs.stylistic,

  // React設定
  {
    plugins: {
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      // React Hooks
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      // React
      'react/jsx-uses-react': 'off',
      'react/react-in-jsx-scope': 'off',
    },
  },

  // Import設定
  {
    plugins: {
      import: importPlugin,
    },
    settings: {
      'import/resolver': {
        typescript: {
          alwaysTryTypes: true,
        },
      },
    },
    rules: {
      'import/order': [
        'error',
        {
          groups: [
            'builtin',
            'external',
            'internal',
            ['parent', 'sibling'],
            'index',
            'object',
            'type',
          ],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'import/no-duplicates': 'warn',
    },
  },

  // カスタムドメインプラグイン設定
  {
    plugins: {
      '@kintone-plugin/domain': domainPlugin,
    },
    rules: {
      '@kintone-plugin/domain/no-unsafe-type-assertion': [
        'error',
        {
          allowInTests: true,
          allowedPaths: ['__mocks__', 'test-utils'],
        },
      ],
      '@kintone-plugin/domain/exhaustive-switch': [
        'error',
        {
          requireNeverCheck: true,
          discriminantProperties: ['type', 'kind', 'tag', '_tag', 'status'],
        },
      ],
    },
  },

  // TypeScript固有のルール調整
  {
    rules: {
      // @cybozu/eslint-config と同様の設定
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'off', // カスタムルールで対応
      '@typescript-eslint/ban-ts-comment': 'off',
      '@typescript-eslint/consistent-type-definitions': 'off',
      'no-console': 'warn',
    },
  },

  // Prettier（競合ルールを無効化）
  prettierConfig
);

/**
 * ルートのデフォルト設定
 */
export default [
  // グローバル ignores
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/plugin/**',
      '**/*.config.ts',
      '**/*.config.js',
      '**/*.config.mjs',
    ],
  },
  ...baseConfig,
];

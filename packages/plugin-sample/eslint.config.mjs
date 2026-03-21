import tseslint from 'typescript-eslint';

import { baseConfig } from '../../eslint.config.mjs';

export default tseslint.config(
  // ignores
  {
    ignores: ['dist/**', 'plugin/**', '*.config.ts'],
  },

  // 共通設定
  ...baseConfig,

  // パッケージ固有設定
  {
    files: ['src/**/*.ts', 'src/**/*.tsx'],
    languageOptions: {
      parserOptions: {
        project: './tsconfig.json',
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: {
      'import/resolver': {
        typescript: {
          project: './tsconfig.json',
        },
      },
    },
    rules: {
      'sort-imports': [
        'error',
        { ignoreCase: true, ignoreDeclarationSort: true },
      ],
    },
  }
);

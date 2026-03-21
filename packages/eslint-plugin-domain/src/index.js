/**
 * @fileoverview ESLint plugin for domain-driven design type safety
 * @description ドメイン駆動設計における型安全性を強制するESLintプラグイン
 */

const noUnsafeTypeAssertion = require('./rules/no-unsafe-type-assertion');
const exhaustiveSwitch = require('./rules/exhaustive-switch');

module.exports = {
  meta: {
    name: '@kintone-plugin/eslint-plugin-domain',
    version: '1.0.0',
  },
  rules: {
    'no-unsafe-type-assertion': noUnsafeTypeAssertion,
    'exhaustive-switch': exhaustiveSwitch,
  },
  configs: {
    recommended: {
      plugins: ['@kintone-plugin/domain'],
      rules: {
        '@kintone-plugin/domain/no-unsafe-type-assertion': 'error',
        '@kintone-plugin/domain/exhaustive-switch': 'error',
      },
    },
    strict: {
      plugins: ['@kintone-plugin/domain'],
      rules: {
        '@kintone-plugin/domain/no-unsafe-type-assertion': [
          'error',
          {
            allowInTests: false,
            allowedPaths: [],
          },
        ],
        '@kintone-plugin/domain/exhaustive-switch': [
          'error',
          {
            requireNeverCheck: true,
            discriminantProperties: ['type', 'kind', 'tag', '_tag', 'status', 'action'],
          },
        ],
      },
    },
  },
};

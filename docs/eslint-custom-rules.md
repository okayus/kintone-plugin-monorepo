# ESLint Flat Config カスタムルール作成ガイド

このドキュメントでは、ESLint Flat Configでカスタムルールを作成し、モノレポ全体で共有する方法を解説します。

## 目次

1. [プラグインパッケージの構造](#プラグインパッケージの構造)
2. [ルールの実装](#ルールの実装)
3. [Flat Configでの使用方法](#flat-configでの使用方法)
4. [テストの書き方](#テストの書き方)

---

## プラグインパッケージの構造

```
packages/eslint-plugin-domain/
├── package.json
├── src/
│   ├── index.js           # プラグインエントリーポイント
│   └── rules/
│       ├── no-unsafe-type-assertion.js
│       ├── exhaustive-switch.js
│       └── __tests__/
│           ├── no-unsafe-type-assertion.test.js
│           └── exhaustive-switch.test.js
└── vitest.config.js
```

### package.json

```json
{
  "name": "@kintone-plugin/eslint-plugin-domain",
  "version": "1.0.0",
  "main": "src/index.js",
  "type": "commonjs",
  "peerDependencies": {
    "eslint": ">=8.0.0",
    "@typescript-eslint/utils": ">=6.0.0"
  },
  "devDependencies": {
    "@typescript-eslint/utils": "^6.21.0",
    "@typescript-eslint/rule-tester": "^6.21.0",
    "vitest": "^1.6.0"
  }
}
```

**ポイント:**
- `type: "commonjs"` - ESLintプラグインはCommonJS形式で記述
- `peerDependencies` - ESLintとTypeScript ESLint utilsを指定

---

## ルールの実装

### プラグインエントリーポイント (src/index.js)

```javascript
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
};
```

**ポイント:**
- `meta.name` と `meta.version` はFlat Configで推奨されるメタデータ
- `rules` オブジェクトにルール名とルールモジュールをマッピング

### ルールの基本構造

```javascript
/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',  // 'problem' | 'suggestion' | 'layout'
    docs: {
      description: 'ルールの説明',
      recommended: true,
    },
    messages: {
      // エラーメッセージのID -> メッセージ本文
      errorId: 'エラーメッセージ',
    },
    schema: [
      // オプションのJSONスキーマ
      {
        type: 'object',
        properties: {
          allowInTests: { type: 'boolean', default: false },
        },
        additionalProperties: false,
      },
    ],
    hasSuggestions: true,  // 自動修正の提案がある場合
  },

  create(context) {
    // オプションの取得
    const options = context.options[0] || {};
    const allowInTests = options.allowInTests || false;

    // ASTノードのビジターを返す
    return {
      // ノードタイプ: 処理関数
      TSAnyKeyword(node) {
        context.report({
          node,
          messageId: 'errorId',
        });
      },
    };
  },
};
```

### 実装例: no-unsafe-type-assertion

`any`型と`as unknown as T`パターンを検出するルール:

```javascript
module.exports = {
  meta: {
    type: 'problem',
    messages: {
      noAnyType: '`any` 型の使用は禁止されています。',
      noAsUnknownAs: '`as unknown as T` パターンは型安全性を破壊します。',
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowInTests: { type: 'boolean', default: false },
          allowedPaths: { type: 'array', items: { type: 'string' } },
        },
      },
    ],
  },

  create(context) {
    const options = context.options[0] || {};
    const filename = context.getFilename();

    // テストファイルの判定
    const isTestFile = filename.includes('.test.') || filename.includes('.spec.');
    if (options.allowInTests && isTestFile) {
      return {};
    }

    return {
      // any 型の検出
      TSAnyKeyword(node) {
        context.report({ node, messageId: 'noAnyType' });
      },

      // as unknown as T パターンの検出
      TSAsExpression(node) {
        if (
          node.expression?.type === 'TSAsExpression' &&
          node.expression.typeAnnotation?.type === 'TSUnknownKeyword'
        ) {
          context.report({ node, messageId: 'noAsUnknownAs' });
        }
      },
    };
  },
};
```

### 実装例: exhaustive-switch

Discriminated Unionの網羅性チェックを強制するルール:

```javascript
module.exports = {
  meta: {
    type: 'problem',
    messages: {
      missingNeverCheck: 'switch文に網羅性チェックがありません。',
      missingDefaultCase: 'default ケースがありません。',
    },
    schema: [
      {
        type: 'object',
        properties: {
          discriminantProperties: {
            type: 'array',
            items: { type: 'string' },
            default: ['type', 'kind', 'tag', 'status'],
          },
        },
      },
    ],
  },

  create(context) {
    const options = context.options[0] || {};
    const discriminantProperties = options.discriminantProperties || ['type', 'kind'];

    // 判別プロパティへのアクセスかチェック
    function isDiscriminantAccess(node) {
      if (node.type !== 'MemberExpression') return false;
      const propertyName = node.property.name;
      return discriminantProperties.includes(propertyName);
    }

    // never型チェックがあるか
    function hasNeverTypeCheck(defaultCase) {
      // BlockStatement内を再帰的にチェック
      function checkStatements(statements) {
        for (const stmt of statements) {
          if (stmt.type === 'BlockStatement') {
            if (checkStatements(stmt.body)) return true;
          }
          if (stmt.type === 'VariableDeclaration') {
            for (const decl of stmt.declarations) {
              if (decl.id?.typeAnnotation?.typeAnnotation?.type === 'TSNeverKeyword') {
                return true;
              }
            }
          }
        }
        return false;
      }
      return checkStatements(defaultCase.consequent);
    }

    return {
      SwitchStatement(node) {
        if (!isDiscriminantAccess(node.discriminant)) return;

        const defaultCase = node.cases.find((c) => c.test === null);

        if (!defaultCase) {
          context.report({ node, messageId: 'missingDefaultCase' });
          return;
        }

        if (!hasNeverTypeCheck(defaultCase)) {
          context.report({ node: defaultCase, messageId: 'missingNeverCheck' });
        }
      },
    };
  },
};
```

---

## Flat Configでの使用方法

### eslint.config.mjs

```javascript
import domainPlugin from '@kintone-plugin/eslint-plugin-domain';

export default [
  {
    plugins: {
      '@kintone-plugin/domain': domainPlugin,
    },
    rules: {
      '@kintone-plugin/domain/no-unsafe-type-assertion': [
        'error',
        {
          allowInTests: true,
          allowedPaths: ['__mocks__'],
        },
      ],
      '@kintone-plugin/domain/exhaustive-switch': [
        'error',
        {
          requireNeverCheck: true,
          discriminantProperties: ['type', 'kind', 'status'],
        },
      ],
    },
  },
];
```

**Flat Configでのプラグイン登録のポイント:**

| ESLintrc形式 | Flat Config形式 |
|--------------|-----------------|
| `plugins: ["@kintone-plugin/domain"]` | `plugins: { '@kintone-plugin/domain': domainPlugin }` |
| 文字列で指定 | オブジェクトで直接参照 |

---

## テストの書き方

### vitest + @typescript-eslint/rule-tester

```javascript
const { RuleTester } = require('@typescript-eslint/rule-tester');
const rule = require('../no-unsafe-type-assertion');

const ruleTester = new RuleTester({
  parser: require.resolve('@typescript-eslint/parser'),
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
  },
});

ruleTester.run('no-unsafe-type-assertion', rule, {
  valid: [
    // 正しいコード（エラーが出ないべき）
    { code: `const value = someValue as string;` },
    {
      code: `const mock: any = {};`,
      options: [{ allowInTests: true }],
      filename: 'test/example.test.ts',
    },
  ],

  invalid: [
    // 誤ったコード（エラーが出るべき）
    {
      code: `const value: any = getValue();`,
      errors: [{ messageId: 'noAnyType' }],
    },
    {
      code: `const user = data as unknown as User;`,
      errors: [{ messageId: 'noAsUnknownAs' }],
    },
  ],
});
```

### テスト実行

```bash
cd packages/eslint-plugin-domain
pnpm test
```

---

## ASTノードタイプ一覧

TypeScriptコードをパースした際の主要なASTノードタイプ:

| ノードタイプ | 説明 | 例 |
|-------------|------|-----|
| `TSAnyKeyword` | any型 | `value: any` |
| `TSUnknownKeyword` | unknown型 | `value: unknown` |
| `TSNeverKeyword` | never型 | `const _: never = x` |
| `TSAsExpression` | 型アサーション | `x as Type` |
| `TSTypeReference` | 型参照 | `Array<T>` |
| `SwitchStatement` | switch文 | `switch (x) {}` |
| `SwitchCase` | caseまたはdefault | `case 'a':` |
| `MemberExpression` | プロパティアクセス | `obj.prop` |

### AST Explorer

ASTの構造を確認するには [AST Explorer](https://astexplorer.net/) を使用:
- Parser: `@typescript-eslint/parser`
- Transform: `ESLint v8`

---

## ヘルパー関数

網羅性チェック用のヘルパー関数（shared パッケージ）:

```typescript
// packages/shared/src/util/assertNever.ts

export function assertNever(value: never, message?: string): never {
  throw new Error(
    message ?? `Unhandled discriminated union member: ${JSON.stringify(value)}`
  );
}

// 使用例
type Action = { type: 'add' } | { type: 'remove' };

function handle(action: Action): string {
  switch (action.type) {
    case 'add':
      return 'added';
    case 'remove':
      return 'removed';
    default:
      return assertNever(action); // 網羅性をTypeScriptが保証
  }
}
```

---

## トラブルシューティング

### ルールが認識されない

1. プラグインが正しくimportされているか確認
2. `plugins` オブジェクトのキー名とルール名のプレフィックスが一致しているか確認

```javascript
// ✅ 正しい
plugins: { '@kintone-plugin/domain': domainPlugin }
rules: { '@kintone-plugin/domain/rule-name': 'error' }

// ❌ 間違い
plugins: { 'domain': domainPlugin }
rules: { '@kintone-plugin/domain/rule-name': 'error' }  // プレフィックス不一致
```

### TypeScript AST ノードが検出されない

TypeScriptパーサーが設定されているか確認:

```javascript
{
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: {
      project: './tsconfig.json',
    },
  },
}
```

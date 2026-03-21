# @kintone-plugin/eslint-plugin-domain

ドメイン駆動設計における型安全性を強制するESLintカスタムルール。

## ルール

### `no-unsafe-type-assertion`

`any` 型と `as unknown as T` パターンを禁止します。

```typescript
// ❌ Error
const value: any = getData();
const user = data as unknown as User;

// ✅ OK
const value: unknown = getData();
const user = isUser(data) ? data : undefined;
```

**オプション:**

| オプション | 型 | デフォルト | 説明 |
|-----------|-----|----------|------|
| `allowInTests` | boolean | `false` | テストファイルでの使用を許可 |
| `allowedPaths` | string[] | `[]` | 許可するファイルパス |

### `exhaustive-switch`

Discriminated Union の switch 文で網羅性チェックを強制します。

```typescript
type Action = { type: 'add' } | { type: 'remove' };

// ❌ Error: default ケースに never チェックがない
function handle(action: Action) {
  switch (action.type) {
    case 'add':
      return 'added';
    default:
      return 'unknown';
  }
}

// ✅ OK: never 型チェックあり
function handle(action: Action) {
  switch (action.type) {
    case 'add':
      return 'added';
    case 'remove':
      return 'removed';
    default: {
      const _exhaustiveCheck: never = action;
      throw new Error(`Unhandled: ${action.type}`);
    }
  }
}

// ✅ OK: assertNever ヘルパー使用
import { assertNever } from '@kintone-plugin/shared';

function handle(action: Action) {
  switch (action.type) {
    case 'add':
      return 'added';
    case 'remove':
      return 'removed';
    default:
      return assertNever(action);
  }
}
```

**オプション:**

| オプション | 型 | デフォルト | 説明 |
|-----------|-----|----------|------|
| `requireNeverCheck` | boolean | `true` | default で never チェックを必須にする |
| `discriminantProperties` | string[] | `['type', 'kind', 'tag', '_tag', 'status']` | 判別プロパティ名 |

## 設定例

```javascript
// .eslintrc.cjs
module.exports = {
  plugins: ['@kintone-plugin/domain'],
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
};
```

## プリセット

```javascript
// recommended
module.exports = {
  extends: ['plugin:@kintone-plugin/domain/recommended'],
};

// strict
module.exports = {
  extends: ['plugin:@kintone-plugin/domain/strict'],
};
```

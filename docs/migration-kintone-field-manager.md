# kintone-field-manager モノレポ移行手順

## 現状の差分まとめ

| 項目 | モノレポ済み (plugin-sample等) | kintone-field-manager (未移行) |
|------|-------------------------------|-------------------------------|
| Git | モノレポの一部 | 独自の `.git` あり |
| パッケージ名 | `@kintone-plugin/xxx` | `kintone-plugin-template` |
| パッケージマネージャ | pnpm (workspace) | npm (`package-lock.json`) |
| Vite設定 | 共通パッケージ `@kintone-plugin/vite-config` | インライン定義(独自) |
| tsconfig | `../../tsconfig.base.json` を extends | 完全独立 (target: es5, jsx: "react" 等) |
| ESLint | ルートの `.eslintrc.base.cjs` を extends | 完全独立 |
| 共有ライブラリ | `@kintone-plugin/shared` を使用 | 使っていない（自前で util 保持） |
| スクリプト名 | `develop:config` (コロン区切り) | `develop_vite_config` (アンダースコア区切り) |
| パスエイリアス | `@kintone-plugin/shared/*` | `@desktop/*`, `@config/*`, `@assets/*` |

---

## Step 1: Git履歴の処理

`.git` ディレクトリを削除してモノレポの管理下に入れる。必要なら事前に git log を保存しておく。

```bash
# 履歴のバックアップ（任意）
cd packages/kintone-field-manager
git log --oneline > /tmp/kintone-field-manager-history.txt

# .git と .github を削除
rm -rf .git .github
```

---

## Step 2: package.json の修正

### 2-1. パッケージ名の変更

```json
"name": "@kintone-plugin/kintone-field-manager"
```

### 2-2. workspace依存の追加

```json
"dependencies": {
  "@kintone-plugin/shared": "workspace:*"
},
"devDependencies": {
  "@kintone-plugin/vite-config": "workspace:*"
}
```

### 2-3. スクリプト名をモノレポ規約に統一

```json
"scripts": {
  "build": "pnpm build:config && pnpm build:desktop && pnpm build:move && pnpm build:pack",
  "build:config": "vite build -c vite_config.config.ts",
  "build:desktop": "vite build -c vite_desktop.config.ts",
  "build:move": "mv dist/config/js/config.js plugin/js && mv dist/desktop/js/desktop.js plugin/js && rm -rf dist",
  "build:pack": "kintone-plugin-packer --ppk private.ppk --out plugin/plugin.zip plugin",
  "develop:config": "vite build -c vite_config.config.ts --watch",
  "develop:desktop": "vite build -c vite_desktop.config.ts --watch",
  "develop_pack": "npm run pack -- --watch",
  "pack": "kintone-plugin-packer --ppk private.ppk --out dist/plugin.zip dist/out",
  "start": "node scripts/npm-start.js",
  "upload": "node scripts/upload.js"
}
```

### 2-4. 不要な依存を削除

Viteベースのビルドに不要な以下のパッケージを削除:

- `@babel/core`, `@babel/preset-env`, `@babel/preset-react`, `@babel/plugin-transform-runtime`
- `babel-loader`, `css-loader`, `style-loader`
- `npm-check-updates`

### 2-5. package-lock.json を削除

```bash
rm package-lock.json
```

pnpm が `pnpm-lock.yaml` で一元管理する。

---

## Step 3: Vite設定を共通パッケージに切り替え

`vite_config.config.ts` と `vite_desktop.config.ts` を以下に書き換え:

**vite_config.config.ts:**
```typescript
import { createConfigViteConfig } from '@kintone-plugin/vite-config';

export default createConfigViteConfig(import.meta.dirname);
```

**vite_desktop.config.ts:**
```typescript
import { createDesktopViteConfig } from '@kintone-plugin/vite-config';

export default createDesktopViteConfig(import.meta.dirname);
```

> 現在は `__dirname` + `process.cwd()` を使っているが、モノレポ版は `import.meta.dirname` を使用する。

---

## Step 4: tsconfig.json をモノレポ基盤に切り替え

ルートの `tsconfig.base.json` を extends し、独自設定を最小限にする。

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "paths": {
      "@kintone-plugin/shared": ["../shared/src"],
      "@kintone-plugin/shared/*": ["../shared/src/*"]
    }
  },
  "include": ["src"]
}
```

### 設定変更の影響

| 設定 | 変更前 | 変更後 | 影響 |
|------|--------|--------|------|
| target | es5 | es2015 | 古いブラウザ対応が不要なら問題なし |
| jsx | "react" | "react-jsx" | `import React from 'react'` が不要になる |
| moduleResolution | "node" | "bundler" | Viteとの相性が向上 |
| module | es2015 | ESNext | dynamic import 等が使える |

---

## Step 5: ESLint設定をモノレポ基盤に切り替え

`.eslintrc.cjs` をルートの base を extends する形に書き換え:

```javascript
module.exports = {
  extends: ['../../.eslintrc.base.cjs'],
  // kintone-field-manager固有のルールがあれば残す
};
```

不要になるファイル:
- `.eslintignore` (ルートで管理する場合)

---

## Step 6: `@kintone-plugin/shared` の利用検討

現在 `src/shared/util/` に自前ユーティリティがある:

- `KintoneUtil.ts`
- `kintoneSdk.ts`
- `KintoneSdk.test.ts`

### 判断基準

- **汎用的なもの** → `@kintone-plugin/shared` に移動
- **kintone-field-manager固有のもの** → `src/shared/` にそのまま残す

> shared パッケージは `util`, `widgets`, `types` のエクスポートを持っている。kintone SDK関連が他のプラグインでも使えるなら移動する価値あり。

---

## Step 7: scripts/npm-start.js の修正

スクリプト名の変更に合わせて更新:

```javascript
// Before
runAll(["develop_vite_config", "develop_vite_desktop", "develop_pack", "upload"], ...)

// After
runAll(["develop:config", "develop:desktop", "develop_pack", "upload"], ...)
```

---

## Step 8: 不要ファイルの削除

| ファイル | 理由 |
|---------|------|
| `package-lock.json` | pnpm が `pnpm-lock.yaml` で一元管理 |
| `.git/` | モノレポの Git で管理 |
| `.github/` | モノレポルートで管理（必要なら統合） |
| `.gitignore` | ルートで管理。固有エントリがあればルートに統合 |
| `.prettierrc` | ルートで管理 |

---

## Step 9: ルートの package.json にスクリプト追加

```json
{
  "scripts": {
    "build:kintone-field-manager": "pnpm --filter @kintone-plugin/kintone-field-manager build",
    "dev:kintone-field-manager": "pnpm --filter @kintone-plugin/kintone-field-manager start"
  }
}
```

---

## Step 10: 依存関係の再インストールとビルド確認

```bash
cd /home/okayu/dev/kintone-plugin/kintone-plugin-monorepo
pnpm install
pnpm --filter @kintone-plugin/kintone-field-manager build
```

---

## リスクと注意点

### TypeScript target変更 (es5 → es2015)

kintone は比較的新しいブラウザで動作するため、es2015 で問題ない可能性が高い。ただしビルド後の動作確認は必須。

### パスエイリアス削除 (`@desktop/*`, `@config/*`, `@assets/*`)

ソースコード内でこれらのエイリアスを使用している箇所があれば相対パスに書き換えが必要。
現在の tsconfig では `@desktop/*` が `./src/ts/desktop/*` にマッピングされているが、実際のディレクトリは `./src/desktop/` であり、不整合がある（実際には使われていない可能性が高い）。

### jsx設定変更 ("react" → "react-jsx")

各 `.tsx` ファイルから `import React from 'react'` を削除できるようになる。ただし既存コードにこの import がある場合も、残しておいてビルドエラーにはならない。

### 共有パッケージ依存

`@kintone-plugin/shared` のAPIが kintone-field-manager の要件に合うか確認が必要。合わない場合は自前の `src/shared/` をそのまま使う。

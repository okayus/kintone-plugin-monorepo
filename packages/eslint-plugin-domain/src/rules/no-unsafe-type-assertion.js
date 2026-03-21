/**
 * @fileoverview Disallow `any` type and `as unknown as T` type assertions
 * @description ドメイン層での型安全性を確保するため、any型とunsafeな型アサーションを禁止
 */

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow `any` type and `as unknown as T` unsafe type assertions',
      recommended: true,
    },
    messages: {
      noAnyType: '`any` 型の使用は禁止されています。適切な型を定義してください。',
      noAsUnknownAs:
        '`as unknown as T` パターンは型安全性を破壊します。型ガードまたは適切な型変換を使用してください。',
      noAnyInGeneric: 'ジェネリクス内での `any` 型の使用は禁止されています。',
    },
    schema: [
      {
        type: 'object',
        properties: {
          allowInTests: {
            type: 'boolean',
            default: false,
          },
          allowedPaths: {
            type: 'array',
            items: { type: 'string' },
            default: [],
          },
        },
        additionalProperties: false,
      },
    ],
  },

  create(context) {
    const options = context.options[0] || {};
    const allowInTests = options.allowInTests || false;
    const allowedPaths = options.allowedPaths || [];

    const filename = context.getFilename();

    // テストファイルかどうかチェック
    const isTestFile =
      filename.includes('.test.') ||
      filename.includes('.spec.') ||
      filename.includes('__tests__');

    if (allowInTests && isTestFile) {
      return {};
    }

    // 許可されたパスかどうかチェック
    if (allowedPaths.some((path) => filename.includes(path))) {
      return {};
    }

    /**
     * TSAsExpression が `as unknown as T` パターンかどうかを判定
     */
    function isAsUnknownAsPattern(node) {
      // node: expr as T
      // node.expression が `expr as unknown` の場合、パターンに該当
      if (
        node.expression &&
        node.expression.type === 'TSAsExpression' &&
        node.expression.typeAnnotation &&
        node.expression.typeAnnotation.type === 'TSUnknownKeyword'
      ) {
        return true;
      }
      return false;
    }

    /**
     * TSAnyKeyword を含むかチェック
     */
    function containsAnyKeyword(typeNode) {
      if (!typeNode) return false;

      if (typeNode.type === 'TSAnyKeyword') {
        return true;
      }

      // 再帰的にチェック（typeArguments は新しいAPI、typeParameters は旧API）
      const typeArgs = typeNode.typeArguments || typeNode.typeParameters;
      if (typeArgs) {
        return typeArgs.params.some(containsAnyKeyword);
      }

      if (typeNode.types) {
        return typeNode.types.some(containsAnyKeyword);
      }

      if (typeNode.elementType) {
        return containsAnyKeyword(typeNode.elementType);
      }

      if (typeNode.typeAnnotation) {
        return containsAnyKeyword(typeNode.typeAnnotation);
      }

      return false;
    }

    return {
      // any 型の直接使用を検出
      TSAnyKeyword(node) {
        // 親ノードをチェックして文脈を判定
        const parent = node.parent;

        // catch句のエラー変数は許可（TypeScript標準）
        if (parent && parent.type === 'CatchClause') {
          return;
        }

        context.report({
          node,
          messageId: 'noAnyType',
        });
      },

      // as unknown as T パターンを検出
      TSAsExpression(node) {
        if (isAsUnknownAsPattern(node)) {
          context.report({
            node,
            messageId: 'noAsUnknownAs',
          });
        }
      },

      // 型パラメータ内の any をチェック
      TSTypeReference(node) {
        const typeArgs = node.typeArguments || node.typeParameters;
        if (typeArgs && containsAnyKeyword(typeArgs)) {
          context.report({
            node,
            messageId: 'noAnyInGeneric',
          });
        }
      },
    };
  },
};

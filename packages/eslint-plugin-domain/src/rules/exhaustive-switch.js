/**
 * @fileoverview Enforce exhaustive switch statements for discriminated unions
 * @description Discriminated Union の switch 文で全ケースの網羅を強制
 */

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Enforce exhaustive switch statements with `never` type check for discriminated unions',
      recommended: true,
    },
    messages: {
      missingNeverCheck:
        'switch 文に網羅性チェック（exhaustive check）がありません。default ケースで `never` 型チェックを追加してください。',
      missingDefaultCase:
        'switch 文に default ケースがありません。Discriminated Union の網羅性を保証するため default ケースを追加してください。',
      suggestExhaustiveCheck:
        'default ケースで `const _exhaustiveCheck: never = value;` を追加して網羅性を保証してください。',
    },
    hasSuggestions: true,
    schema: [
      {
        type: 'object',
        properties: {
          requireNeverCheck: {
            type: 'boolean',
            default: true,
            description: 'Require explicit never type check in default case',
          },
          discriminantProperties: {
            type: 'array',
            items: { type: 'string' },
            default: ['type', 'kind', 'tag', '_tag', 'status'],
            description: 'Property names that indicate a discriminated union',
          },
        },
        additionalProperties: false,
      },
    ],
  },

  create(context) {
    const options = context.options[0] || {};
    const requireNeverCheck = options.requireNeverCheck !== false;
    const discriminantProperties = options.discriminantProperties || [
      'type',
      'kind',
      'tag',
      '_tag',
      'status',
    ];

    /**
     * switch の discriminant がオブジェクトプロパティアクセスかどうか
     * 例: switch (action.type) の action.type
     */
    function isDiscriminantAccess(node) {
      if (node.type !== 'MemberExpression') {
        return false;
      }

      const propertyName = node.property.name || node.property.value;
      return discriminantProperties.includes(propertyName);
    }

    /**
     * default ケースに never 型チェックがあるかどうか
     */
    function hasNeverTypeCheck(defaultCase) {
      if (!defaultCase || !defaultCase.consequent) {
        return false;
      }

      /**
       * ステートメントの配列をチェック
       */
      function checkStatements(statements) {
        for (const statement of statements) {
          // BlockStatement の場合は再帰的にチェック
          if (statement.type === 'BlockStatement') {
            if (checkStatements(statement.body)) {
              return true;
            }
            continue;
          }

          // const _exhaustiveCheck: never = value; パターンを検出
          if (statement.type === 'VariableDeclaration') {
            for (const decl of statement.declarations) {
              if (
                decl.id &&
                decl.id.typeAnnotation &&
                decl.id.typeAnnotation.typeAnnotation &&
                decl.id.typeAnnotation.typeAnnotation.type === 'TSNeverKeyword'
              ) {
                return true;
              }
            }
          }

          // assertNever(value) 関数呼び出しパターンを検出
          if (statement.type === 'ExpressionStatement') {
            const expr = statement.expression;
            if (
              expr.type === 'CallExpression' &&
              expr.callee.type === 'Identifier' &&
              (expr.callee.name === 'assertNever' || expr.callee.name === 'exhaustiveCheck')
            ) {
              return true;
            }
          }

          // return assertNever(value) パターン
          if (statement.type === 'ReturnStatement' && statement.argument) {
            const arg = statement.argument;
            if (
              arg.type === 'CallExpression' &&
              arg.callee.type === 'Identifier' &&
              (arg.callee.name === 'assertNever' || arg.callee.name === 'exhaustiveCheck')
            ) {
              return true;
            }
          }

          // throw new Error() with never comment も許可
          if (statement.type === 'ThrowStatement') {
            // throw 文があれば、コメントをチェック
            const sourceCode = context.getSourceCode();
            const comments = sourceCode.getCommentsBefore(statement);
            if (comments.some((c) => c.value.includes('exhaustive') || c.value.includes('never'))) {
              return true;
            }
          }
        }
        return false;
      }

      return checkStatements(defaultCase.consequent);
    }

    /**
     * switch 文が return/throw で終わる case のみを持っているかチェック
     * （フォールスルーがないかの簡易チェック）
     */
    function allCasesTerminate(switchStatement) {
      const cases = switchStatement.cases;
      for (let i = 0; i < cases.length; i++) {
        const caseNode = cases[i];
        const consequent = caseNode.consequent;

        if (consequent.length === 0 && i < cases.length - 1) {
          // フォールスルー（次のケースへ）
          continue;
        }

        const lastStatement = consequent[consequent.length - 1];
        if (
          lastStatement &&
          lastStatement.type !== 'ReturnStatement' &&
          lastStatement.type !== 'ThrowStatement' &&
          lastStatement.type !== 'BreakStatement'
        ) {
          return false;
        }
      }
      return true;
    }

    return {
      SwitchStatement(node) {
        // discriminant が判別プロパティへのアクセスかチェック
        if (!isDiscriminantAccess(node.discriminant)) {
          return;
        }

        const cases = node.cases;
        const defaultCase = cases.find((c) => c.test === null);

        // default ケースがない場合
        if (!defaultCase) {
          context.report({
            node,
            messageId: 'missingDefaultCase',
            suggest: [
              {
                desc: 'Add default case with exhaustive check',
                fix(fixer) {
                  const discriminantText = context.getSourceCode().getText(node.discriminant);
                  const objectName = node.discriminant.object.name;
                  const lastCase = cases[cases.length - 1];
                  const insertPosition = lastCase
                    ? lastCase.range[1]
                    : node.range[1] - 1;

                  const defaultCode = `\n      default: {\n        const _exhaustiveCheck: never = ${objectName};\n        throw new Error(\`Unhandled case: \${${discriminantText}}\`);\n      }`;

                  return fixer.insertTextAfterRange([insertPosition, insertPosition], defaultCode);
                },
              },
            ],
          });
          return;
        }

        // default ケースはあるが never チェックがない場合
        if (requireNeverCheck && !hasNeverTypeCheck(defaultCase)) {
          context.report({
            node: defaultCase,
            messageId: 'missingNeverCheck',
            suggest: [
              {
                desc: 'Add never type exhaustive check',
                fix(fixer) {
                  const objectName = node.discriminant.object.name;
                  const discriminantText = context.getSourceCode().getText(node.discriminant);

                  // default: の後に挿入
                  const colonToken = context
                    .getSourceCode()
                    .getTokenAfter(
                      defaultCase.consequent[0] || context.getSourceCode().getLastToken(defaultCase)
                    );

                  const neverCheck = `\n        const _exhaustiveCheck: never = ${objectName};\n        throw new Error(\`Unhandled case: \${${discriminantText}}\`);`;

                  if (defaultCase.consequent.length === 0) {
                    return fixer.insertTextAfter(
                      context.getSourceCode().getLastToken(defaultCase),
                      ` {${neverCheck}\n      }`
                    );
                  }

                  return null;
                },
              },
            ],
          });
        }
      },
    };
  },
};

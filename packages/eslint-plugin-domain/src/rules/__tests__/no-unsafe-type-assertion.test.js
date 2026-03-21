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
    // 正しい型アサーション
    {
      code: `const value = someValue as string;`,
    },
    {
      code: `const value = someValue as SomeType;`,
    },
    // 型ガードの使用
    {
      code: `
        function isString(value: unknown): value is string {
          return typeof value === 'string';
        }
      `,
    },
    // unknown 型の直接使用は OK
    {
      code: `const value: unknown = getValue();`,
    },
    // テストファイルでの any 許可（オプション有効時）
    {
      code: `const mock: any = {};`,
      options: [{ allowInTests: true }],
      filename: 'test/example.test.ts',
    },
    // 許可されたパスでの any
    {
      code: `const legacy: any = {};`,
      options: [{ allowedPaths: ['legacy/'] }],
      filename: 'src/legacy/adapter.ts',
    },
  ],

  invalid: [
    // any 型の使用
    {
      code: `const value: any = getValue();`,
      errors: [{ messageId: 'noAnyType' }],
    },
    {
      code: `function process(data: any): void {}`,
      errors: [{ messageId: 'noAnyType' }],
    },
    {
      code: `const fn = (x: any) => x;`,
      errors: [{ messageId: 'noAnyType' }],
    },
    // as unknown as パターン
    {
      code: `const value = someValue as unknown as TargetType;`,
      errors: [{ messageId: 'noAsUnknownAs' }],
    },
    {
      code: `const result = (data as unknown as User).name;`,
      errors: [{ messageId: 'noAsUnknownAs' }],
    },
    // ジェネリクス内の any
    {
      code: `const list: Array<any> = [];`,
      errors: [{ messageId: 'noAnyType' }],
    },
    {
      code: `const map: Map<string, any> = new Map();`,
      errors: [{ messageId: 'noAnyType' }],
    },
    // 複合ケース
    {
      code: `
        function unsafe(data: any): any {
          return data as unknown as Result;
        }
      `,
      errors: [
        { messageId: 'noAnyType' },
        { messageId: 'noAnyType' },
        { messageId: 'noAsUnknownAs' },
      ],
    },
  ],
});

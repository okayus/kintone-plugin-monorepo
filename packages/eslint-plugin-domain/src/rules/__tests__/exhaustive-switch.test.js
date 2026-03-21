const { RuleTester } = require('@typescript-eslint/rule-tester');
const rule = require('../exhaustive-switch');

const ruleTester = new RuleTester({
  parser: require.resolve('@typescript-eslint/parser'),
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
  },
});

ruleTester.run('exhaustive-switch', rule, {
  valid: [
    // never チェック付きの正しい switch
    {
      code: `
        type Action = { type: 'add' } | { type: 'remove' };
        function handle(action: Action) {
          switch (action.type) {
            case 'add':
              return 'added';
            case 'remove':
              return 'removed';
            default: {
              const _exhaustiveCheck: never = action;
              throw new Error('Unhandled');
            }
          }
        }
      `,
    },
    // assertNever 関数を使用
    {
      code: `
        type State = { kind: 'loading' } | { kind: 'ready' };
        function render(state: State) {
          switch (state.kind) {
            case 'loading':
              return 'Loading...';
            case 'ready':
              return 'Ready!';
            default:
              return assertNever(state);
          }
        }
      `,
    },
    // exhaustiveCheck 関数を使用
    {
      code: `
        type Status = { status: 'pending' } | { status: 'done' };
        function process(item: Status) {
          switch (item.status) {
            case 'pending':
              return 1;
            case 'done':
              return 2;
            default:
              exhaustiveCheck(item);
          }
        }
      `,
    },
    // discriminant プロパティでない場合はチェックしない
    {
      code: `
        function getValue(key: string) {
          switch (key) {
            case 'a':
              return 1;
            case 'b':
              return 2;
          }
        }
      `,
    },
    // requireNeverCheck: false の場合
    {
      code: `
        type Event = { type: 'click' } | { type: 'hover' };
        function handle(event: Event) {
          switch (event.type) {
            case 'click':
              return 'clicked';
            default:
              return 'other';
          }
        }
      `,
      options: [{ requireNeverCheck: false }],
    },
    // カスタム discriminant プロパティ
    {
      code: `
        type Message = { action: 'send' } | { action: 'receive' };
        function process(msg: Message) {
          switch (msg.action) {
            case 'send':
              return 'sending';
            case 'receive':
              return 'receiving';
            default: {
              const _exhaustiveCheck: never = msg;
              throw new Error('Unhandled');
            }
          }
        }
      `,
      options: [{ discriminantProperties: ['type', 'kind', 'action'] }],
    },
  ],

  invalid: [
    // default ケースがない
    {
      code: `
        type Action = { type: 'add' } | { type: 'remove' };
        function handle(action: Action) {
          switch (action.type) {
            case 'add':
              return 'added';
            case 'remove':
              return 'removed';
          }
        }
      `,
      errors: [{ messageId: 'missingDefaultCase' }],
    },
    // default はあるが never チェックがない
    {
      code: `
        type Action = { type: 'add' } | { type: 'remove' };
        function handle(action: Action) {
          switch (action.type) {
            case 'add':
              return 'added';
            default:
              return 'unknown';
          }
        }
      `,
      errors: [{ messageId: 'missingNeverCheck' }],
    },
    // kind プロパティでも検出
    {
      code: `
        type State = { kind: 'loading' } | { kind: 'error' };
        function render(state: State) {
          switch (state.kind) {
            case 'loading':
              return 'Loading';
          }
        }
      `,
      errors: [{ messageId: 'missingDefaultCase' }],
    },
    // status プロパティでも検出
    {
      code: `
        type Task = { status: 'pending' } | { status: 'done' };
        function check(task: Task) {
          switch (task.status) {
            case 'pending':
              return false;
            default:
              console.log('done');
          }
        }
      `,
      errors: [{ messageId: 'missingNeverCheck' }],
    },
  ],
});

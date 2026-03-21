/**
 * Exhaustive type checking helper for discriminated unions
 * @description Discriminated Union の網羅性チェック用ヘルパー関数
 *
 * @example
 * type Action = { type: 'add' } | { type: 'remove' };
 *
 * function handle(action: Action): string {
 *   switch (action.type) {
 *     case 'add':
 *       return 'added';
 *     case 'remove':
 *       return 'removed';
 *     default:
 *       // TypeScript will error if a case is not handled
 *       return assertNever(action);
 *   }
 * }
 */
export function assertNever(value: never, message?: string): never {
  throw new Error(
    message ?? `Unhandled discriminated union member: ${JSON.stringify(value)}`
  );
}

/**
 * Type guard helper for exhaustive checking without throwing
 * @description 例外を投げずに網羅性をチェックしたい場合に使用
 *
 * @example
 * function getLabel(status: Status): string | undefined {
 *   switch (status.type) {
 *     case 'active':
 *       return 'Active';
 *     case 'inactive':
 *       return 'Inactive';
 *     default:
 *       exhaustiveCheck(status);
 *       return undefined;
 *   }
 * }
 */
export function exhaustiveCheck(_value: never): void {
  // This function intentionally does nothing at runtime
  // It exists only for compile-time exhaustiveness checking
}

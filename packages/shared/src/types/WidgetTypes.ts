import type { WidgetProps } from '@rjsf/utils';

/**
 * kintone アプリ情報の型
 */
export interface KintoneApp {
  appId: string;
  name: string;
}

/**
 * kintone フィールド情報の型
 */
export interface KintoneField {
  code: string;
  label: string;
  type: string;
}

/**
 * kintone ビュー情報の型
 */
export interface KintoneView {
  id: string;
  name: string;
  type: string;
}

/**
 * カスタムウィジェットの共通プロパティ（ジェネリック版）
 */
export interface CustomWidgetBaseProps<TFormContext = unknown>
  extends WidgetProps {
  value: string;
  onChange: (value: string) => void;
  formContext?: TFormContext;
}

/**
 * アプリセレクターのプロパティ
 */
export interface AppSelectorProps<TFormContext = unknown>
  extends CustomWidgetBaseProps<TFormContext> {
  value: string;
}

/**
 * フィールドセレクターのプロパティ
 */
export interface FieldSelectorProps<TFormContext = unknown>
  extends CustomWidgetBaseProps<TFormContext> {
  value: string;
}

/**
 * ビューセレクターのプロパティ
 */
export interface ViewSelectorProps<TFormContext = unknown>
  extends CustomWidgetBaseProps<TFormContext> {
  value: string;
}

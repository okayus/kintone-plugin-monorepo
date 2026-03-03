/**
 * レコードコピープラグインの設定スキーマ
 * config.schema.json から生成
 */

export interface FieldMapping {
  sourceField: string;
  targetField: string;
}

export interface CopySetting {
  name: string;
  targetAppId: string;
  fieldMappings?: FieldMapping[];
}

export interface CommonSetting {
  buttonLabel?: string;
}

export interface ConfigSchema {
  commonSetting?: CommonSetting;
  settings: CopySetting[];
}

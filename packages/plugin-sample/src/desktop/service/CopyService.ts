import type { ConfigSchema, CopySetting } from '../../shared/types/Config';
import type { Record as KintoneRecord } from '@kintone/rest-api-client/lib/src/client/types';
import type { KintoneSdk } from '@kintone-plugin/shared/util';

interface CopyResult {
  success: boolean;
  message: string;
  copiedCount: number;
}

export class CopyService {
  private config: ConfigSchema;
  private kintoneSdk: KintoneSdk;

  constructor(config: ConfigSchema, kintoneSdk: KintoneSdk) {
    this.config = config;
    this.kintoneSdk = kintoneSdk;
  }

  async copySelectedRecords(sourceAppId: number): Promise<CopyResult> {
    // 現在の絞り込み条件でレコードを取得
    const query = kintone.app.getQueryCondition() || '';
    const records = await this.kintoneSdk.getRecords(sourceAppId, [], query);

    if (!records.records.length) {
      return {
        success: false,
        message: '対象のレコードがありません。',
        copiedCount: 0,
      };
    }

    let totalCopied = 0;

    for (const setting of this.config.settings) {
      if (!setting.targetAppId) continue;

      const copiedCount = await this.copyRecordsToApp(records.records, setting);
      totalCopied += copiedCount;
    }

    return {
      success: true,
      message: `${totalCopied} 件のレコードをコピーしました。`,
      copiedCount: totalCopied,
    };
  }

  private async copyRecordsToApp(
    sourceRecords: KintoneRecord[],
    setting: CopySetting
  ): Promise<number> {
    if (!setting.fieldMappings || setting.fieldMappings.length === 0) {
      console.warn(
        `Setting "${setting.name}" has no field mappings. Skipping.`
      );
      return 0;
    }

    const newRecords = sourceRecords.map((record) => {
      const newRecord: Record<string, { value: unknown }> = {};

      for (const mapping of setting.fieldMappings!) {
        const sourceValue = record[mapping.sourceField];
        if (sourceValue) {
          newRecord[mapping.targetField] = {
            value: (sourceValue as { value: unknown }).value,
          };
        }
      }

      return newRecord;
    });

    // レコードを作成
    try {
      const { KintoneRestAPIClient } = await import('@kintone/rest-api-client');
      const client = new KintoneRestAPIClient();

      await client.record.addAllRecords({
        app: Number(setting.targetAppId),
        records: newRecords,
      });

      return newRecords.length;
    } catch (error) {
      console.error(
        `Failed to copy records to app ${setting.targetAppId}:`,
        error
      );
      throw error;
    }
  }
}

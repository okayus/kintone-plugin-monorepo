import { KintoneRestAPIClient } from '@kintone/rest-api-client';
import { KintoneSdk } from '@kintone-plugin/shared/util';
import React from 'react';
import ReactDOM from 'react-dom/client';

import CopyButton from './components/CopyButton';
import { CopyService } from './service/CopyService';

import type { ConfigSchema } from '../shared/types/Config';

((PLUGIN_ID) => {
  kintone.events.on('app.record.index.show', async () => {
    const pluginConfig = kintone.plugin.app.getConfig(PLUGIN_ID).config;
    if (!pluginConfig) return;

    const config: ConfigSchema = JSON.parse(pluginConfig).config;
    const restApiClient = new KintoneRestAPIClient();
    const kintoneSdk = new KintoneSdk(restApiClient);
    const copyService = new CopyService(config, kintoneSdk);

    const buttonLabel = config.commonSetting?.buttonLabel || 'レコードをコピー';

    const handleCopyButtonClick = async () => {
      try {
        const selectedRecords = kintone.app.getFieldElements('$id');
        if (!selectedRecords || selectedRecords.length === 0) {
          alert('コピーするレコードを選択してください。');
          return;
        }

        const currentAppId = kintone.app.getId();
        if (!currentAppId) {
          alert('アプリIDが取得できません。');
          return;
        }

        const result = await copyService.copySelectedRecords(currentAppId);
        alert(result.message);
      } catch (error) {
        console.error('Error:', error);
        alert('エラーが発生しました: ' + error);
      }
    };

    // ボタンをレンダリング
    const headerSpaceElement = kintone.app.getHeaderSpaceElement();
    if (!headerSpaceElement) {
      console.error('Header space element not found.');
      return;
    }

    const existingButtonRoot = document.getElementById('copy-button-root');
    if (existingButtonRoot && headerSpaceElement.contains(existingButtonRoot)) {
      headerSpaceElement.removeChild(existingButtonRoot);
    }

    const buttonRoot = document.createElement('div');
    buttonRoot.id = 'copy-button-root';
    buttonRoot.style.display = 'inline-block';
    buttonRoot.style.marginLeft = '10px';
    headerSpaceElement.appendChild(buttonRoot);

    const root = ReactDOM.createRoot(buttonRoot);
    root.render(
      <CopyButton onClick={handleCopyButtonClick} label={buttonLabel} />
    );
  });
})(kintone.$PLUGIN_ID);

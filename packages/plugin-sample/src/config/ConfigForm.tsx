import { customWidgets } from '@kintone-plugin/shared/widgets';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Form from '@rjsf/mui';
import validator from '@rjsf/validator-ajv8';
import React, { useEffect, useMemo, useState } from 'react';

import configSchema from '../shared/jsonSchema/config.schema.json';

import type { ConfigSchema, CopySetting } from '../shared/types/Config';
import type { IChangeEvent } from '@rjsf/core';
import type { RJSFSchema, UiSchema } from '@rjsf/utils';

interface ConfigFormProps {
  pluginId: string;
}

const createDefaultSetting = (): CopySetting => ({
  name: '新しい設定',
  targetAppId: '',
  fieldMappings: [],
});

const ConfigForm: React.FC<ConfigFormProps> = ({ pluginId }) => {
  const [formData, setFormData] = useState<ConfigSchema>({
    commonSetting: { buttonLabel: 'レコードをコピー' },
    settings: [],
  });
  const [currentTab, setCurrentTab] = useState(0);

  // Load config on mount
  useEffect(() => {
    const loadConfig = () => {
      try {
        const responseConfig = kintone.plugin.app.getConfig(pluginId);
        if (responseConfig.config) {
          const parsedConfig = JSON.parse(responseConfig.config);
          if (parsedConfig?.config) {
            setFormData(parsedConfig.config);
          }
        }
      } catch (error) {
        console.error('Failed to load config:', error);
      }
    };
    loadConfig();
  }, [pluginId]);

  const handleAddTab = () => {
    setFormData((prev) => ({
      ...prev,
      settings: [...prev.settings, createDefaultSetting()],
    }));
    setCurrentTab(formData.settings.length);
  };

  const handleDeleteTab = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      settings: prev.settings.filter((_, i) => i !== index),
    }));
    if (currentTab >= formData.settings.length - 1) {
      setCurrentTab(Math.max(0, formData.settings.length - 2));
    }
  };

  const handleSettingChange = (e: IChangeEvent<CopySetting>) => {
    if (!e.formData) return;
    setFormData((prev) => ({
      ...prev,
      settings: prev.settings.map((s, i) =>
        i === currentTab ? e.formData! : s
      ),
    }));
  };

  const handleCommonSettingChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    setFormData((prev) => ({
      ...prev,
      commonSetting: {
        ...prev.commonSetting,
        buttonLabel: e.target.value,
      },
    }));
  };

  const handleSubmit = () => {
    const configSetting = { config: formData };
    kintone.plugin.app.setConfig(
      { config: JSON.stringify(configSetting) },
      () => {
        alert('設定が保存されました。');
        window.location.href = '../../flow?app=' + kintone.app.getId();
      }
    );
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(formData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plugin-sample-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        setFormData(data);
        alert('設定をインポートしました。');
      } catch (error) {
        alert('ファイルの読み込みに失敗しました。');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const settingSchema: RJSFSchema = useMemo(() => {
    const schema = configSchema.properties.settings.items as RJSFSchema;
    return schema;
  }, []);

  const settingUiSchema: UiSchema = useMemo(
    () => ({
      targetAppId: {
        'ui:widget': 'appSelector',
      },
      fieldMappings: {
        items: {
          sourceField: {
            'ui:widget': 'fieldSelector',
          },
          targetField: {
            'ui:placeholder': 'コピー先フィールドコードを入力',
          },
        },
      },
    }),
    []
  );

  const currentSetting = formData.settings[currentTab];

  return (
    <Box sx={{ p: 2 }}>
      <Typography variant="h5" sx={{ mb: 2 }}>
        レコードコピープラグイン設定
      </Typography>

      {/* 共通設定 */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="h6" sx={{ mb: 2 }}>
          共通設定
        </Typography>
        <TextField
          label="ボタンラベル"
          value={formData.commonSetting?.buttonLabel || ''}
          onChange={handleCommonSettingChange}
          fullWidth
        />
      </Paper>

      {/* タブ付き設定 */}
      <Paper sx={{ mb: 2 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={currentTab} onChange={(_, v) => setCurrentTab(v)}>
            {formData.settings.map((setting, index) => (
              <Tab
                key={index}
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <span>{setting.name || `設定 ${index + 1}`}</span>
                    {formData.settings.length > 1 && (
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteTab(index);
                        }}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Box>
                }
              />
            ))}
            <IconButton onClick={handleAddTab} sx={{ ml: 1 }}>
              <AddIcon />
            </IconButton>
          </Tabs>
        </Box>

        {currentSetting && (
          <Box sx={{ p: 2 }}>
            <Form
              schema={settingSchema}
              uiSchema={settingUiSchema}
              formData={currentSetting}
              validator={validator}
              onChange={handleSettingChange}
              widgets={customWidgets}
              formContext={{
                formData,
                currentIndex: currentTab,
                currentSetting,
              }}
            >
              <div />
            </Form>
          </Box>
        )}

        {formData.settings.length === 0 && (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={handleAddTab}
            >
              設定を追加
            </Button>
          </Box>
        )}
      </Paper>

      {/* アクションボタン */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <input
            type="file"
            accept=".json"
            onChange={handleImport}
            style={{ display: 'none' }}
            id="import-button"
          />
          <label htmlFor="import-button">
            <Button variant="outlined" component="span">
              インポート
            </Button>
          </label>
          <Button variant="outlined" onClick={handleExport}>
            エクスポート
          </Button>
        </Box>
        <Button
          variant="contained"
          color="primary"
          onClick={handleSubmit}
          disabled={formData.settings.length === 0}
        >
          保存
        </Button>
      </Box>
    </Box>
  );
};

export default ConfigForm;

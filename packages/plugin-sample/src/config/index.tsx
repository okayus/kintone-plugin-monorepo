import React from 'react';
import { createRoot } from 'react-dom/client';

import ConfigForm from './ConfigForm';

((PLUGIN_ID) => {
  const configElement = document.getElementById('config');
  if (!configElement) {
    throw new Error('Config element not found');
  }
  createRoot(configElement).render(
    <ConfigForm pluginId={PLUGIN_ID as string} />
  );
})(kintone.$PLUGIN_ID);

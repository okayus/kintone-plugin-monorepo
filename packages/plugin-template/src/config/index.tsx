import { KintoneSdk, KintoneUtil } from "@kintone-plugin/shared/util";
import React from "react";
import { createRoot } from "react-dom/client";

import ConfigForm from "./ConfigForm";

(async (PLUGIN_ID) => {
  const configElement = document.getElementById("config");
  if (!configElement) {
    throw new Error("Config element not found");
  }
  createRoot(configElement).render(
    <ConfigForm
      pluginId={PLUGIN_ID as string}
      kintoneSdk={new KintoneSdk()}
      kintoneUtil={KintoneUtil}
    />,
  );
})(kintone.$PLUGIN_ID);

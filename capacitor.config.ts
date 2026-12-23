import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "app.aether.ott",
  appName: "AETHER",
  webDir: "out",
  backgroundColor: "#06070a",
  server: {
    androidScheme: "https",
  },
  android: {
    backgroundColor: "#06070a",
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;

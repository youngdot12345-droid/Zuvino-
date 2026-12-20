import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.zunivo.app",
  appName: "Zunivo",
  webDir: "dist",
  server: {
    androidScheme: "https"
  }
};

export default config;

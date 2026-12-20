import { readFile, writeFile, mkdir } from "node:fs/promises";

const manifestPath = "android/app/src/main/AndroidManifest.xml";
const manifest = await readFile(manifestPath, "utf8");
const appId = "ca-app-pub-1870611975077186~6919634004";
const marker = 'com.google.android.gms.ads.APPLICATION_ID';
if (!manifest.includes(marker)) {
  const metadata = `    <meta-data android:name="${marker}" android:value="${appId}" />\n`;
  if (!manifest.includes("</application>")) throw new Error("Android manifest has no application element.");
  await writeFile(manifestPath, manifest.replace("</application>", metadata + "  </application>"));
}
console.log("Configured Zunivo's AdMob Android application ID.");

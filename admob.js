import { Capacitor } from "@capacitor/core";
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPosition,
  BannerAdSize
} from "@capacitor-community/admob";

// Google's official Android test banner. Keep this in use until the native
// build, consent flow, and AdMob app review are verified on a test device.
const ANDROID_TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
let started = false;

export async function startAdMob() {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android" || started) return;

  try {
    let consent = await AdMob.requestConsentInfo();
    if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
      consent = await AdMob.showConsentForm();
    }
    if (!consent.canRequestAds) return;

    await AdMob.initialize();
    await AdMob.showBanner({
      adId: ANDROID_TEST_BANNER_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 64,
      npa: true
    });
    started = true;
  } catch (error) {
    // Advertising must never prevent the social app from opening or working.
    console.warn("Zunivo AdMob initialization failed; continuing without ads.", error);
  }
}

import { Linking } from 'react-native';

// The one place the app hands a URL to the phone (a web page, the dialer,
// later the maps app). openURL needs no <queries> entry on Android 11+ (only
// canOpenURL does), and it rejects when no app can open the URL, so the
// caller reports that.
export async function openUrl(url: string): Promise<void> {
  await Linking.openURL(url);
}

// This app's page in the phone's Settings, where a permission refused for
// good can be allowed again. Rejects when Settings can't be opened.
export async function openAppSettings(): Promise<void> {
  await Linking.openSettings();
}

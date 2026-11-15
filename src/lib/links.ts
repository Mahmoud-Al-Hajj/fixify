import { Linking } from 'react-native';

// The one place the app hands a URL to the phone (a web page, the dialer,
// later the maps app). openURL needs no <queries> entry on Android 11+ (only
// canOpenURL does), and it rejects when no app can open the URL, so the
// caller reports that.
export async function openUrl(url: string): Promise<void> {
  await Linking.openURL(url);
}

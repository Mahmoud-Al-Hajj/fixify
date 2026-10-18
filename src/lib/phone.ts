import { Linking } from 'react-native';

// The one place the app hands a number to the phone. Opens the dialer with
// the number filled in; it never places the call. openURL needs no <queries>
// entry on Android 11+ (only canOpenURL does), and it rejects when no app
// can dial, so the caller reports that.
export async function openDialer(phone: string): Promise<void> {
  // The server allows spaces, dashes and brackets (fixify-server
  // src/routes/auth.schema.ts:3); a tel: URL takes only digits and "+".
  const number = phone.replace(/[^\d+]/g, '');
  if (!/\d/.test(number)) {
    throw new Error(`Not a phone number: "${phone}"`);
  }
  await Linking.openURL(`tel:${number}`);
}

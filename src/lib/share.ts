import type { RefObject } from 'react';
import { Share, type View } from 'react-native';

// The one share wrapper (SH1). The view to capture: the share sheet's preview,
// so what the customer sees is what is sent.
export type ShareTarget = RefObject<View | null>;

export type ShareResult = 'image' | 'text';

const DIALOG_TITLE = 'Share the diagnosis';

// Captures the view as a PNG and opens Android's share sheet with it. When
// the view can't be captured or the phone can't share a file, the text is
// shared instead (docs/decisions.md, "Deliberate catches"). Android doesn't
// report whether anything was sent, so a dismissed sheet resolves too. Rejects
// only when the text share itself fails.
//
// Both libraries are loaded on the first call, not imported at the top: they
// look up their native modules when loaded, and a build made before they were
// added would otherwise fail on start. There the capture fails and the text
// is shared.
export async function shareImageOrText(
  target: ShareTarget,
  fallbackText: string,
): Promise<ShareResult> {
  const uri = await captureImage(target);
  if (uri !== null) {
    const Sharing = await import('expo-sharing');
    await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: DIALOG_TITLE });
    return 'image';
  }
  await Share.share({ message: fallbackText }, { dialogTitle: DIALOG_TITLE });
  return 'text';
}

// The PNG's file uri, or null when it can't be made or shared as a file.
async function captureImage(target: ShareTarget): Promise<string | null> {
  try {
    const [{ captureRef }, Sharing] = await Promise.all([
      import('react-native-view-shot'),
      import('expo-sharing'),
    ]);
    if (target.current === null || !(await Sharing.isAvailableAsync())) return null;
    return await captureRef(target, { format: 'png', result: 'tmpfile' });
  } catch {
    return null;
  }
}

import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

// The only module that uses the image picker and the image manipulator.
// Photos are compressed on the phone before upload: long edge about 1280 px,
// JPEG about 80% (fixify-server docs/ai-plan.md §4.4).
const LONG_EDGE = 1280;
const JPEG_QUALITY = 0.8;

// What a pick gave: local file URIs, still uncompressed, or why there are none.
export type PickResult =
  { status: 'picked'; uris: string[] } | { status: 'cancelled' } | { status: 'denied' };

// The resize that brings the long edge down to LONG_EDGE, or null when the
// photo is already small enough (or its size is unknown).
export function resizeFor(
  width: number,
  height: number,
): { width: number } | { height: number } | null {
  if (width <= 0 || height <= 0 || Math.max(width, height) <= LONG_EDGE) return null;
  return width >= height ? { width: LONG_EDGE } : { height: LONG_EDGE };
}

function toResult(result: ImagePicker.ImagePickerResult, limit: number): PickResult {
  if (result.canceled) return { status: 'cancelled' };
  return { status: 'picked', uris: result.assets.slice(0, limit).map((asset) => asset.uri) };
}

// The system photo picker, which needs no permission. Some pickers ignore the
// selection limit, so the result is capped again.
export async function pickFromLibrary(limit: number): Promise<PickResult> {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
  });
  return toResult(result, limit);
}

export async function takeWithCamera(): Promise<PickResult> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) return { status: 'denied' };
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'] });
  return toResult(result, 1);
}

// Returns the URI of a compressed JPEG copy. The size is read from the decoded
// image rather than the picker, which can report it before rotation.
export async function compressPhoto(uri: string): Promise<string> {
  // Native objects, freed here rather than left to the garbage collector.
  const natives: { release(): void }[] = [];
  try {
    const loader = ImageManipulator.manipulate(uri);
    natives.push(loader);
    const original = await loader.renderAsync();
    natives.push(original);
    const context = ImageManipulator.manipulate(original);
    natives.push(context);
    const size = resizeFor(original.width, original.height);
    if (size) context.resize(size);
    const image = await context.renderAsync();
    natives.push(image);
    const saved = await image.saveAsync({ compress: JPEG_QUALITY, format: SaveFormat.JPEG });
    return saved.uri;
  } finally {
    natives.forEach((native) => native.release());
  }
}

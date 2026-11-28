// Taking or picking the receipt photo and preparing it for upload (team doc §18.4):
// JPEG (iPhones shoot HEIC, which the backend refuses), at most 1600 px on the
// long side, quality about 0.7. Smaller is faster and cheaper, and still readable.

import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

const MAX_SIDE = 1600;
const JPEG_QUALITY = 0.7;

export type PhotoSource = 'camera' | 'library';

export class PhotoError extends Error {}

/** Opens the camera or the gallery. Returns the URI of a prepared JPEG, or null if cancelled. */
export async function getReceiptPhoto(source: PhotoSource): Promise<string | null> {
  if (source === 'camera') {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new PhotoError(
        'Ценко няма достъп до камерата. Разреши го в настройките на телефона или избери снимка от галерията.',
      );
    }
  }

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', allowsEditing: false, quality: 1 };
  const picked =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (picked.canceled || !picked.assets?.length) return null;

  const asset = picked.assets[0];
  try {
    return await toUploadJpeg(asset.uri, asset.width, asset.height);
  } catch {
    throw new PhotoError('Снимката не може да се отвори. Опитай с друга снимка.');
  }
}

/** Re-encodes as JPEG, shrinking the long side to MAX_SIDE when it is larger. */
async function toUploadJpeg(uri: string, width: number, height: number): Promise<string> {
  // Decoding already downsampled keeps big camera photos from using lots of memory.
  const context = ImageManipulator.manipulate(uri, { maxWidth: MAX_SIDE, maxHeight: MAX_SIDE });
  // width/height can be 0 when the system does not report them; then the load options above do the work.
  if (width > MAX_SIDE || height > MAX_SIDE) {
    context.resize(width >= height ? { width: MAX_SIDE, height: null } : { width: null, height: MAX_SIDE });
  }
  const image = await context.renderAsync();
  try {
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
    return saved.uri;
  } finally {
    image.release();
    context.release();
  }
}

/** Removes our prepared copy from the phone's cache (the receipt photo is not kept). */
export function deleteReceiptPhoto(uri: string | null) {
  if (!uri || Platform.OS === 'web') return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Already gone, or not ours to delete (e.g. a gallery file): nothing to do.
  }
}

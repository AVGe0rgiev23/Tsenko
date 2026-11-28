// „Сподели доказателство“ (#27): the backend draws a PNG card from the same photo
// (photo, receipt date, matched lines with paid and reported prices and their source).
// On a phone this is sharing, not downloading: save it to the cache for a moment,
// open the phone's share menu, then delete it.

import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

import { api } from '@/lib/api/client';

export class ShareError extends Error {}

/** Shown before sharing: the card includes the receipt photo. */
export const PRIVACY_NOTE = 'Провери снимката за лични данни (номер на карта, име) преди да я споделиш.';

const FILE_NAME = 'tsenko-dokazatelstvo.png';

export async function shareEvidence(photoUri: string): Promise<void> {
  // Throws ApiError with the backend's message, e.g. 400 when no line has a confirmed match.
  const png = await api.postReceiptEvidence(photoUri);

  if (Platform.OS === 'web') {
    saveInBrowser(png);
    return;
  }

  if (!(await Sharing.isAvailableAsync())) {
    throw new ShareError('Този телефон не позволява споделяне от приложението.');
  }

  // A new name each time, so an old card that was not cleaned up never gets in the way.
  const file = new File(Paths.cache, `${Date.now()}-${FILE_NAME}`);
  try {
    file.create();
    // Awaited in case the write is asynchronous: the share menu must see the whole file.
    await file.write(new Uint8Array(png));
    await Sharing.shareAsync(file.uri, {
      mimeType: 'image/png',
      UTI: 'public.png',
      dialogTitle: 'Сподели доказателството',
    });
  } finally {
    try {
      if (file.exists) file.delete();
    } catch {
      // The cache is cleaned by the system anyway.
    }
  }
}

/** The web has no share menu for local files: the browser downloads the PNG instead. */
function saveInBrowser(png: ArrayBuffer) {
  const url = URL.createObjectURL(new Blob([png], { type: 'image/png' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = FILE_NAME;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

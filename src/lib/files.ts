import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';

import { api } from './api';
import { supabase } from './supabase';
import type { DocPayload } from './types';

const MAX_BYTES = 10 * 1024 * 1024;
const EXT_OK = ['pdf', 'jpg', 'jpeg', 'png'];

export type PickedUpload = { path: string; name: string; mimeType: string; size: number };

/**
 * Lets the user choose a PDF, JPG or PNG (10 MB at most, as on the website) and uploads it into the
 * business's own storage folder using a one-time upload address from the website's server.
 * Returns null when the user cancels.
 */
/** `onPicked` runs once the person has chosen a file, so the screen can show its upload loader only then. */
export async function pickAndUpload(purpose: 'document' | 'return', onPicked?: () => void): Promise<PickedUpload | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png'], copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.length) return null;
  const asset = res.assets[0];
  onPicked?.();
  const ext = (asset.name.split('.').pop() ?? '').toLowerCase();
  if (!EXT_OK.includes(ext)) throw new Error('Only PDF, JPG or PNG files are allowed');
  const bytes = asset.file ? await asset.file.arrayBuffer() : await new File(asset.uri).arrayBuffer();
  if (bytes.byteLength === 0) throw new Error('File is empty');
  if (bytes.byteLength > MAX_BYTES) throw new Error('File must be 10 MB or smaller');

  const target = await api<{ path: string; token: string; contentType: string }>('uploads/url', { ext, purpose });
  const up = await supabase.storage.from('business-documents').uploadToSignedUrl(target.path, target.token, bytes, { contentType: target.contentType });
  if (up.error) throw new Error('Could not upload file');
  return { path: target.path, name: asset.name.slice(0, 200), mimeType: target.contentType, size: bytes.byteLength };
}

/** Opens one of the business's stored files through a link that expires in a minute. */
export async function openStoredFile(path: string) {
  const { url } = await api<{ url: string }>('files/url', { path });
  await WebBrowser.openBrowserAsync(url);
}

/** Saves a PDF from the ERP (invoice, proof of delivery, credit note) and opens the share sheet. */
export async function shareDocument(doc: DocPayload) {
  if (!doc) throw new Error('This document is not available yet.');
  const name = doc.fileName.replace(/[^\w.-]+/g, '-') || 'document.pdf';
  if (Platform.OS === 'web') {
    const a = document.createElement('a');
    a.href = `data:${doc.mimeType};base64,${doc.base64}`;
    a.download = name;
    a.click();
    return;
  }
  const file = new File(Paths.cache, `${Date.now()}-${name}`);
  file.create({ overwrite: true });
  await file.write(doc.base64, { encoding: 'base64' });
  await shareFile(file.uri, doc.mimeType);
}

async function shareFile(uri: string, mimeType: string) {
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(uri, { mimeType, UTI: mimeType === 'application/pdf' ? 'com.adobe.pdf' : undefined, dialogTitle: 'Share document' });
}

/** Turns an HTML page (the GST invoice) into a PDF and shares it; on the web it opens the print dialog. */
export async function shareHtmlAsPdf(html: string) {
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }
  const { uri } = await Print.printToFileAsync({ html, width: 842, height: 595 });
  await shareFile(uri, 'application/pdf');
}

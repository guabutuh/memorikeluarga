/**
 * sync-drive-photos.mjs
 *
 * Script untuk update daftar foto & video dari Google Drive ke public/photos.json
 * Jalankan saat ada foto atau video baru: node sync-drive-photos.mjs
 *
 * Cara pakai:
 * 1. Isi GOOGLE_API_KEY di bawah (buat di console.cloud.google.com, gratis)
 * 2. Jalankan: node sync-drive-photos.mjs
 * 3. Push ke git: git add public/photos.json && git commit -m "update foto dan video" && git push
 */

import { writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { join, dirname } from 'path';

// ============================================================
// KONFIGURASI - Isi ini sesuai punya kamu
// ============================================================
const FOLDER_IDS = [
  '1rvEOVGK93P2eYwnOO2FFB-_fpndCTqVo', // Folder 1
  '11azeD18W5HKcNFUgaRyhNVHCSi-P9_x0', // Folder 2
  '1dhmDKoyjVFeH9ZfVNxZD6zl0PFPDJNqq', // Folder 3
];
const GOOGLE_API_KEY = 'AIzaSyCrjrM4yaN7BCuSl0CrixIbJpIX8sBUgQE'; // Buat di: console.cloud.google.com
// ============================================================

async function fetchFilesFromFolder(folderId, apiKey, albumName = 'LEBARAN') {
  const items = [];
  let pageToken = null;

  do {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and (mimeType contains 'image/' or mimeType contains 'video/') and trashed = false`,
      fields: 'nextPageToken,files(id,name,mimeType,createdTime,videoMediaMetadata(durationMillis))',
      pageSize: '100',
      orderBy: 'createdTime desc',
      key: apiKey,
    });
    if (pageToken) params.set('pageToken', pageToken);

    const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`);
    const data = await res.json();

    if (!res.ok) {
      throw new Error(`Drive API error: ${data.error?.message || res.status}`);
    }

    for (const file of data.files || []) {
      const isVideo = typeof file.mimeType === 'string' && file.mimeType.startsWith('video/');
      const durationMs = file.videoMediaMetadata?.durationMillis
        ? Number(file.videoMediaMetadata.durationMillis)
        : undefined;

      const entry = {
        id: file.id,
        name: file.name.replace(/\.[^.]+$/, ''),
        fileName: file.name,
        albumName,
        mimeType: file.mimeType || '',
        type: isVideo ? 'video' : 'image',
        createdTime: file.createdTime
          ? new Date(file.createdTime).toLocaleDateString('id-ID', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })
          : '',
      };

      if (isVideo && Number.isFinite(durationMs) && durationMs > 0) {
        entry.durationMillis = durationMs;
      }

      items.push(entry);
    }
    pageToken = data.nextPageToken;
  } while (pageToken);

  // Fetch subfolders recursively
  const subParams = new URLSearchParams({
    q: `'${folderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
    fields: 'files(id,name)',
    pageSize: '50',
    key: apiKey,
  });
  const subRes = await fetch(`https://www.googleapis.com/drive/v3/files?${subParams}`);
  const subData = await subRes.json();
  for (const sub of subData.files || []) {
    const subItems = await fetchFilesFromFolder(sub.id, apiKey, sub.name);
    items.push(...subItems);
  }

  return items;
}

async function main() {
  if (GOOGLE_API_KEY === 'ISI_API_KEY_KAMU_DI_SINI') {
    console.error('Isi GOOGLE_API_KEY dulu di dalam file sync-drive-photos.mjs.');
    process.exit(1);
  }

  console.log(`Mengambil daftar foto & video dari ${FOLDER_IDS.length} folder Google Drive...`);
  const allItems = [];
  let hadError = false;

  for (const folderId of FOLDER_IDS) {
    try {
      const items = await fetchFilesFromFolder(folderId, GOOGLE_API_KEY, 'LEBARAN');
      const vCount = items.filter((i) => i.type === 'video').length;
      const pCount = items.length - vCount;
      allItems.push(...items);
      console.log(`Berhasil ambil ${pCount} foto & ${vCount} video dari folder: ${folderId}`);
    } catch (err) {
      hadError = true;
      console.error(`Gagal ambil dari folder ${folderId}:`, err.message);
    }
  }

  if (allItems.length === 0) {
    console.error('Tidak ada data yang berhasil diambil. public/photos.json tidak diubah.');
    process.exit(1);
  }

  const totalVideos = allItems.filter((i) => i.type === 'video').length;
  const totalImages = allItems.length - totalVideos;
  console.log(`Total terkumpul: ${totalImages} foto & ${totalVideos} video (${allItems.length} item)`);

  const output = {
    updatedAt: new Date().toISOString(),
    totalPhotos: totalImages,
    totalVideos,
    totalItems: allItems.length,
    photos: allItems,
  };

  const __dirname = dirname(fileURLToPath(import.meta.url));
  const outPath = join(__dirname, 'public', 'photos.json');
  writeFileSync(outPath, JSON.stringify(output, null, 2), 'utf8');
  console.log('Disimpan ke public/photos.json');

  if (hadError) {
    console.warn('Perhatian: sebagian folder gagal diambil. Periksa pesan di atas.');
  }
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});

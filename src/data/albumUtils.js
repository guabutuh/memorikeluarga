// Helpers for OmaOpa - Web Arsip Foto Keluarga Besar

const ID_MONTHS = {
  januari: 0,
  februari: 1,
  maret: 2,
  april: 3,
  mei: 4,
  juni: 5,
  juli: 6,
  agustus: 7,
  september: 8,
  oktober: 9,
  november: 10,
  desember: 11,
};

const SHORT_MONTHS = {
  id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

const LONG_MONTHS = {
  id: [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ],
  en: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ],
};

export const ALBUM_ORDER = ['LEBARAN', 'day 2', 'day 1', 'photobox'];

export const ALBUM_OPTIONS = [
  { id: 'LEBARAN', label: { id: 'Lebaran', en: 'Lebaran' } },
  { id: 'day 2', label: { id: 'Day 2', en: 'Day 2' } },
  { id: 'day 1', label: { id: 'Day 1', en: 'Day 1' } },
  { id: 'photobox', label: { id: 'Photobox', en: 'Photobox' } },
  { id: 'kumpul', label: { id: 'Kumpul Rumah', en: 'Home Gathering' } },
  { id: 'spesial', label: { id: 'Hari Spesial', en: 'Special Day' } },
  { id: 'liburan', label: { id: 'Jalan-jalan', en: 'Trip' } },
];

export function getAlbumLabel(albumKey, lang = 'id') {
  const found = ALBUM_OPTIONS.find((item) => item.id === albumKey);
  if (found) return found.label[lang] || found.label.id;
  if (!albumKey) return lang === 'id' ? 'Arsip' : 'Archive';
  return albumKey.charAt(0).toUpperCase() + albumKey.slice(1);
}

export function parsePhotoDate(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();

  // Year only ("1998")
  const yearOnly = /^(\d{4})$/.exec(trimmed);
  if (yearOnly) {
    return new Date(Number(yearOnly[1]), 0, 1);
  }

  // ISO YYYY-MM-DD
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (iso) {
    return new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
  }

  // Indonesian "24 Maret 2026"
  const idMatch = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(trimmed);
  if (idMatch) {
    const m = ID_MONTHS[idMatch[2].toLowerCase()];
    if (m !== undefined) return new Date(Number(idMatch[3]), m, Number(idMatch[1]));
  }

  return null;
}

export function formatShortDate(dateObj, lang = 'id') {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return '';
  const months = SHORT_MONTHS[lang] || SHORT_MONTHS.id;
  return `${dateObj.getDate()} ${months[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
}

export function formatMonthYear(dateObj, lang = 'id') {
  if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return '';
  const months = SHORT_MONTHS[lang] || SHORT_MONTHS.id;
  return `${months[dateObj.getMonth()]} ${dateObj.getFullYear()}`;
}

export function formatLongMonth(monthIndex, lang = 'id') {
  const months = LONG_MONTHS[lang] || LONG_MONTHS.id;
  return months[monthIndex] || '';
}

const VIDEO_EXTENSIONS = /\.(mp4|mov|m4v|webm|avi|3gp|mkv)$/i;

export function isVideoItem(item) {
  if (!item) return false;
  if (item.type === 'video' || item.mediaType === 'video') return true;
  if (typeof item.mimeType === 'string' && item.mimeType.startsWith('video/')) return true;
  if (typeof item.fileName === 'string' && VIDEO_EXTENSIONS.test(item.fileName)) return true;
  return false;
}

export function formatDuration(ms) {
  const num = Number(ms);
  if (!Number.isFinite(num) || num <= 0) return '';
  const totalSec = Math.round(num / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${hours}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatPhotoTitle(rawName, albumKey, indexInAlbum, lang = 'id', mediaType = 'image') {
  if (!rawName || typeof rawName !== 'string') {
    return `${getAlbumLabel(albumKey, lang)} ${String(indexInAlbum + 1).padStart(2, '0')}`;
  }

  const name = rawName.trim();

  // iOS filename timestamp: 20240410_073718831_iOS
  const iosMatch = /^(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})/.exec(name);
  if (iosMatch) {
    const months = SHORT_MONTHS[lang] || SHORT_MONTHS.id;
    return `${Number(iosMatch[3])} ${months[Number(iosMatch[2]) - 1]} ${iosMatch[1]}, ${iosMatch[4]}:${iosMatch[5]}`;
  }

  // original 2026-03-22 ...
  const origMatch = /^original\s+(\d{4})-(\d{2})-(\d{2})/i.exec(name);
  if (origMatch) {
    const d = new Date(Number(origMatch[1]), Number(origMatch[2]) - 1, Number(origMatch[3]));
    return formatShortDate(d, lang);
  }

  if (/^selfie-time-slideshow/i.test(name)) {
    return 'Photobox (slideshow)';
  }

  if (/^selfie-time-edited/i.test(name)) {
    return lang === 'id' ? 'Photobox (edit)' : 'Photobox (edited)';
  }

  if (/^selfie-time-\d+$/i.test(name)) {
    return `Photobox ${String(indexInAlbum + 1).padStart(2, '0')}`;
  }

  const imgMatch = /^(?:IMG|VID|MOV)[_-](\d+)$/i.exec(name);
  if (imgMatch) {
    if (mediaType === 'video') return `Video ${imgMatch[1]}`;
    return lang === 'id' ? `Foto ${imgMatch[1]}` : `Photo ${imgMatch[1]}`;
  }

  if (/^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/i.test(name)) {
    return `${getAlbumLabel(albumKey, lang)} ${String(indexInAlbum + 1).padStart(2, '0')}`;
  }

  return name;
}

export function normalizeDrivePhotos(rawPhotos) {
  if (!Array.isArray(rawPhotos)) return [];
  const counters = new Map();

  return rawPhotos.map((item) => {
    const albumKey = item.albumName || 'LEBARAN';
    const indexInAlbum = counters.get(albumKey) || 0;
    counters.set(albumKey, indexInAlbum + 1);

    const isVideo = isVideoItem(item);
    const parsedDate = parsePhotoDate(item.createdTime);
    const year = parsedDate ? parsedDate.getFullYear() : null;
    const durationMillis = item.durationMillis ? Number(item.durationMillis) : null;

    return {
      id: item.id,
      rawName: item.name || item.fileName || '',
      fileName: item.fileName || '',
      albumKey,
      indexInAlbum,
      mediaType: isVideo ? 'video' : 'image',
      mimeType: item.mimeType || '',
      durationMillis,
      durationLabel: isVideo ? formatDuration(durationMillis) : '',
      desc: '',
      location: '',
      people: [],
      createdTime: item.createdTime || '',
      year,
      timestamp: parsedDate ? parsedDate.getTime() : 0,
      dateObj: parsedDate,
      datePrecision: 'day',
      source: 'drive',
      thumbSrc: `https://drive.google.com/thumbnail?id=${item.id}&sz=w640`,
      previewSrc: isVideo ? `https://drive.google.com/file/d/${item.id}/preview` : '',
      src: isVideo
        ? `https://drive.google.com/file/d/${item.id}/view`
        : `https://drive.google.com/thumbnail?id=${item.id}&sz=w2000`,
    };
  });
}

export function normalizeLocalPhotos(rawLocal) {
  if (!Array.isArray(rawLocal)) return [];

  return rawLocal.map((item, idx) => {
    const albumKey = item.albumKey || mapLegacyCategory(item.category);
    const rawYear = item.year ? Number(item.year) : null;
    const rawDate = item.date || (rawYear ? String(rawYear) : '');
    const parsedDate = parsePhotoDate(rawDate);
    const isYearOnly = /^\d{4}$/.test(String(rawDate).trim());
    const year = rawYear || (parsedDate ? parsedDate.getFullYear() : null);

    return {
      id: item.id || `local_${idx}_${Date.now()}`,
      rawName: item.name || item.title || '',
      fileName: item.fileName || '',
      albumKey,
      indexInAlbum: idx,
      mediaType: 'image',
      mimeType: '',
      durationMillis: null,
      durationLabel: '',
      desc: item.desc || '',
      location: item.location || '',
      people: Array.isArray(item.people) ? item.people : [],
      createdTime: rawDate,
      year,
      timestamp: parsedDate ? parsedDate.getTime() : Date.now(),
      dateObj: parsedDate,
      datePrecision: isYearOnly ? 'year' : 'day',
      source: 'local',
      thumbSrc: item.dataUrl || item.thumbSrc || item.src,
      previewSrc: '',
      src: item.dataUrl || item.src,
    };
  });
}

function mapLegacyCategory(cat) {
  if (cat === 'hariraya') return 'LEBARAN';
  if (cat === 'ultah') return 'spesial';
  if (cat === 'harian') return 'kumpul';
  if (cat === 'liburan') return 'liburan';
  return 'kumpul';
}

/**
 * Merges base photos with family-saved metadata overlays (stories, tags, location, edited titles).
 */
export function applyPhotoMetadata(photo, metaMap, lang = 'id') {
  const ov = metaMap?.[photo.id];
  const baseTitle = formatPhotoTitle(
    photo.rawName,
    photo.albumKey,
    photo.indexInAlbum,
    lang,
    photo.mediaType
  );
  const title = ov?.title?.trim() || baseTitle;
  const desc = ov?.desc !== undefined ? ov.desc : photo.desc;
  const location = ov?.location !== undefined ? ov.location : photo.location;
  const people = Array.isArray(ov?.people) ? ov.people : photo.people || [];
  const comments = Array.isArray(ov?.comments) ? ov.comments : [];

  return {
    ...photo,
    displayTitle: title,
    desc,
    location,
    people,
    comments,
  };
}

export function buildAlbumSummaries(photos, lang = 'id') {
  const map = new Map();

  for (const p of photos) {
    const list = map.get(p.albumKey) || [];
    list.push(p);
    map.set(p.albumKey, list);
  }

  const orderedKeys = [
    ...ALBUM_ORDER.filter((k) => map.has(k)),
    ...Array.from(map.keys()).filter((k) => !ALBUM_ORDER.includes(k)),
  ];

  return orderedKeys.map((key) => {
    const items = map.get(key) || [];
    const dated = items.filter((p) => p.dateObj).sort((a, b) => a.timestamp - b.timestamp);
    const first = dated[0]?.dateObj;
    const last = dated[dated.length - 1]?.dateObj;

    let dateRange = '';
    if (first && last) {
      const a = formatMonthYear(first, lang);
      const b = formatMonthYear(last, lang);
      dateRange = a === b ? a : `${a} - ${b}`;
    }

    const videoCount = items.filter((p) => p.mediaType === 'video').length;
    const imageCount = items.length - videoCount;
    const coverPhoto = items.find((p) => p.mediaType !== 'video') || items[0] || null;

    return {
      key,
      label: getAlbumLabel(key, lang),
      count: items.length,
      imageCount,
      videoCount,
      coverPhoto,
      dateRange,
      firstDate: first || null,
      lastDate: last || null,
    };
  });
}

export function getDecadeKey(year) {
  if (!year) return 'unknown';
  if (year < 1980) return 'pre-1980';
  const start = Math.floor(year / 10) * 10;
  return `${start}s`;
}

export function getDecadeLabel(decadeKey, lang = 'id') {
  if (decadeKey === 'pre-1980') return lang === 'id' ? 'Sebelum 1980' : 'Before 1980';
  if (decadeKey === 'unknown') return lang === 'id' ? 'Tanpa tanggal' : 'Undated';
  const num = decadeKey.replace('s', '');
  return lang === 'id' ? `${num}-an` : `${num}s`;
}

export function buildDecadeGroups(photos, lang = 'id') {
  const byDecade = new Map();

  for (const p of photos) {
    const dec = getDecadeKey(p.year);
    const entry = byDecade.get(dec) || { key: dec, label: getDecadeLabel(dec, lang), count: 0, years: new Map() };
    entry.count += 1;
    const yrKey = p.year ? String(p.year) : 'unknown';
    const yrEntry = entry.years.get(yrKey) || {
      year: p.year,
      key: yrKey,
      count: 0,
      imageCount: 0,
      videoCount: 0,
      coverPhoto: p,
    };
    yrEntry.count += 1;
    if (p.mediaType === 'video') yrEntry.videoCount += 1;
    else {
      yrEntry.imageCount += 1;
      if (yrEntry.coverPhoto?.mediaType === 'video') yrEntry.coverPhoto = p;
    }
    entry.years.set(yrKey, yrEntry);
    byDecade.set(dec, entry);
  }

  return Array.from(byDecade.values())
    .sort((a, b) => {
      if (a.key === 'unknown') return 1;
      if (b.key === 'unknown') return -1;
      if (a.key === 'pre-1980') return 1;
      if (b.key === 'pre-1980') return -1;
      return Number(b.key.replace('s', '')) - Number(a.key.replace('s', ''));
    })
    .map((dec) => ({
      ...dec,
      years: Array.from(dec.years.values()).sort((a, b) => (b.year || 0) - (a.year || 0)),
    }));
}

/**
 * Selects an honest flashback photo: exact month+day from a prior year first,
 * otherwise same month from an earlier year, otherwise the oldest dated archive photo.
 */
export function pickFlashbackPhoto(photos, lang = 'id') {
  const dated = photos.filter((p) => p.dateObj && p.datePrecision === 'day' && p.mediaType !== 'video');
  if (dated.length === 0) return null;

  const today = new Date();
  const thisMonth = today.getMonth();
  const thisDay = today.getDate();
  const thisYear = today.getFullYear();

  const exactMatch = dated.find(
    (p) => p.dateObj.getMonth() === thisMonth && p.dateObj.getDate() === thisDay && p.dateObj.getFullYear() < thisYear
  );
  if (exactMatch) {
    const yearsAgo = thisYear - exactMatch.dateObj.getFullYear();
    return {
      photo: exactMatch,
      tag: lang === 'id' ? 'Kenangan hari ini' : 'On this day',
      subNote: lang === 'id' ? `${yearsAgo} tahun yang lalu` : `${yearsAgo} years ago`,
    };
  }

  const sameMonth = dated
    .filter((p) => p.dateObj.getMonth() === thisMonth && p.dateObj.getFullYear() < thisYear)
    .sort((a, b) => a.timestamp - b.timestamp)[0];
  if (sameMonth) {
    const yearsAgo = thisYear - sameMonth.dateObj.getFullYear();
    const monthName = formatLongMonth(thisMonth, lang);
    return {
      photo: sameMonth,
      tag: lang === 'id' ? `Kilas balik ${monthName}` : `${monthName} flashback`,
      subNote: lang === 'id' ? `${yearsAgo} tahun yang lalu` : `${yearsAgo} years ago`,
    };
  }

  const oldest = [...dated].sort((a, b) => a.timestamp - b.timestamp)[0];
  return {
    photo: oldest,
    tag: lang === 'id' ? 'Arsip terlama' : 'Earliest archive photo',
    subNote: formatShortDate(oldest.dateObj, lang),
  };
}

export function formatPhotoDateLabel(photo, lang = 'id') {
  if (!photo.dateObj) return photo.year ? String(photo.year) : '';
  if (photo.datePrecision === 'year') return String(photo.dateObj.getFullYear());
  return formatShortDate(photo.dateObj, lang);
}

export function formatYearOrLocation(photo, lang = 'id') {
  const yearOrDate = photo.year ? String(photo.year) : formatPhotoDateLabel(photo, lang);
  if (yearOrDate && photo.location) return `${yearOrDate} • ${photo.location}`;
  return photo.location || yearOrDate || getAlbumLabel(photo.albumKey, lang);
}

export const COPY = {
  id: {
    skipToContent: 'Lewati ke konten utama',
    navHome: 'Beranda',
    navAlbums: 'Album & Acara',
    navPeople: 'Orang',
    navDecades: 'Dekade',
    uploadCta: 'Unggah Foto',
    settingsLabel: 'Pengaturan tampilan',
    menu: 'Menu',
    closeMenu: 'Tutup',
    close: 'Tutup',
    textSizeLabel: 'Ukuran teks',
    textSmall: 'Kecil',
    textNormal: 'Normal',
    textLarge: 'Besar',
    themeLabel: 'Tema',
    themeLight: 'Terang',
    themeDark: 'Gelap',
    langLabel: 'Bahasa',
    guide: 'Panduan',
    lock: 'Kunci album',

    // Lock screen
    lockTitle: 'Arsip foto keluarga Oma & Opa',
    lockDesc: 'Masukkan sandi keluarga untuk membuka album kenangan bersama.',
    passwordLabel: 'Sandi keluarga',
    passwordPlaceholder: 'Masukkan sandi',
    showPassword: 'Tampilkan sandi',
    hidePassword: 'Sembunyikan sandi',
    unlockBtn: 'Buka album',
    wrongPass: 'Sandi tidak sesuai. Periksa huruf besar dan angka, lalu coba lagi.',
    archiveSummaryLabel: 'media tersimpan di arsip',
    photoUnit: 'foto',
    videoUnit: 'video',
    albumUnit: 'album',
    archiveLockNote: 'Ringkasan album ditampilkan di sini. Foto dan video baru terlihat setelah sandi dibuka.',

    // Media filter
    filterAllMedia: 'Semua',
    filterPhotos: 'Foto',
    filterVideos: 'Video',
    videoBadge: 'Video',
    openFullVideo: 'Buka di Google Drive',
    videoPlayerNote: 'Pemutar video menggunakan Google Drive. Jika video baru diunggah, tunggu sebentar bila Drive masih memprosesnya.',

    // Home
    homeTitle: 'Linimasa keluarga',
    searchLabel: 'Cari foto keluarga',
    searchPlaceholder: 'Cari nama orang, tahun, lokasi, atau cerita',
    clearSearch: 'Hapus pencarian',
    sortLabel: 'Urutkan foto',
    sortNewest: 'Terbaru lebih dulu',
    sortOldest: 'Terlama lebih dulu',
    openStoryBtn: 'Lihat cerita',
    jumpToAlbumBtn: 'Buka album',
    resetFilters: 'Hapus filter',
    allPhotosHeading: 'Semua foto & video',
    showingCount: (shown, total, unit = 'item') => `Menampilkan ${shown} dari ${total} ${unit}`,
    loadMore: (count) => `Muat ${count} lagi`,
    showAll: (remaining) => `Tampilkan semua (${remaining})`,

    // Albums view
    albumsTitle: 'Album & acara',
    albumsSubtitle: 'Koleksi foto yang dikelompokkan berdasarkan momen bersama.',
    backToAlbums: 'Kembali ke semua album',

    // People view
    peopleTitle: 'Silsilah & orang',
    peopleSubtitle: 'Kelompokkan foto berdasarkan anggota keluarga yang ditandai.',
    addPersonLabel: 'Tambah nama anggota keluarga',
    addPersonPlaceholder: 'Contoh: Oma, Opa, Ibu, Ayah',
    addPersonBtn: 'Tambah nama',
    peopleEmptyTitle: 'Belum ada nama anggota keluarga yang ditandai',
    peopleEmptyDesc: 'Tambahkan nama di atas, atau buka salah satu foto lalu tandai siapa saja yang ada di foto tersebut.',
    peopleLocalNote: 'Daftar nama dan penandaan orang disimpan di browser perangkat ini.',
    taggedPhotosHeading: (name) => `Foto bersama ${name}`,
    backToPeople: 'Kembali ke daftar orang',
    personExistsErr: 'Nama tersebut sudah ada di daftar.',
    personEmptyErr: 'Tulis nama terlebih dahulu.',
    removePersonHint: 'Hapus dari direktori',

    // Decades view
    decadesTitle: 'Dekade & arsip waktu',
    decadesSubtitle: 'Telusuri foto berdasarkan era dan tahun pengambilan.',
    backToDecades: 'Kembali ke semua dekade',

    // States
    loadingTitle: 'Memuat daftar foto keluarga...',
    emptyArchiveTitle: 'Belum ada foto di sini',
    emptyArchiveDesc: 'Unggah foto dari HP atau komputer untuk mulai mengisi arsip ini.',
    emptySearchTitle: 'Tidak ada foto yang cocok',
    emptySearchDesc: 'Coba kata kunci lain atau hapus filter untuk melihat semua foto.',
    fetchErrorMsg: 'Daftar foto dari Google Drive belum bisa dimuat. Unggahan lokal tetap bisa dibuka.',
    retryLoad: 'Coba muat ulang',
    thumbError: 'Foto gagal dimuat',
    lightboxError: 'Foto ukuran penuh gagal dimuat. Coba gunakan tombol Buka foto penuh.',

    // Lightbox (story-first)
    prevPhoto: 'Sebelumnya',
    nextPhoto: 'Berikutnya',
    zoomIn: 'Perbesar',
    zoomOut: 'Perkecil',
    downloadBtn: 'Unduh resolusi asli',
    openOriginalBtn: 'Buka foto penuh',
    editInfoBtn: 'Ubah',
    saveBtn: 'Simpan',
    cancelBtn: 'Batal',
    fieldTitle: 'Judul',
    fieldLocation: 'Lokasi',
    locationPlaceholder: 'Contoh: Bandung',
    peopleInPhoto: 'Siapa saja di foto ini',
    addTagPlaceholder: 'Tambah nama lalu Enter',
    addTagBtn: 'Tambah',
    noPeopleTagged: 'Belum ada nama ditandai.',
    storyHeading: 'Cerita di balik foto',
    addStoryBtn: 'Tambah cerita',
    editStoryBtn: 'Ubah cerita',
    storyPlaceholder: 'Ceritakan momen, suasana, atau kenangan dari foto ini',
    noStoryYet: 'Belum ada cerita. Tambahkan catatan agar generasi berikutnya mengenal momen ini.',
    commentsHeading: 'Kolom kenangan',
    noCommentsYet: 'Belum ada catatan kenangan. Tulis komentar pertama untuk foto ini.',
    commentNameLabel: 'Nama Anda',
    commentNamePlaceholder: 'Contoh: Rina',
    commentBodyLabel: 'Kenangan atau komentar',
    commentBodyPlaceholder: 'Tulis kenangan tentang foto ini',
    commentSubmitBtn: 'Kirim catatan',
    commentErr: 'Isi nama dan komentar terlebih dahulu.',
    localMetaNote: 'Cerita, tag nama, lokasi, dan komentar disimpan di browser perangkat ini.',
    sourceDrive: 'Google Drive',
    sourceLocal: 'Perangkat ini',
    metaAlbum: 'Album',
    metaDate: 'Tanggal',
    metaFile: 'Nama berkas',
    deletePhotoBtn: 'Hapus foto lokal',
    confirmDeletePrompt: 'Hapus foto lokal ini secara permanen dari perangkat?',
    confirmDelete: 'Hapus',

    // Upload modal
    uploadTitle: 'Unggah foto baru',
    uploadSubtitle: 'Cukup isi tahun dan judul singkat. Data lain bersifat opsional.',
    dropzoneHeading: 'Pilih foto dari HP atau komputer',
    dropzoneSub: 'Tarik berkas ke sini atau tekan tombol di bawah.',
    pickPhotoBtn: 'Pilih berkas foto',
    changePhotoBtn: 'Ganti foto',
    uploadTitleLabel: 'Judul singkat (wajib)',
    uploadTitlePlaceholder: 'Contoh: Makan siang bersama di rumah',
    uploadYearLabel: 'Tahun / perkiraan tahun (wajib)',
    uploadDateLabel: 'Tanggal lengkap (opsional)',
    uploadAlbumLabel: 'Album / acara (opsional)',
    uploadLocationLabel: 'Lokasi (opsional)',
    uploadLocationPlaceholder: 'Contoh: Bandung',
    uploadPeopleLabel: 'Siapa di foto (opsional)',
    uploadPeoplePlaceholder: 'Pisahkan dengan koma, misal: Oma, Opa',
    uploadStoryLabel: 'Cerita di balik foto (opsional)',
    uploadStoryPlaceholder: 'Cerita singkat tentang momen ini',
    uploadNotice: 'Foto yang diunggah disimpan di browser perangkat ini dan tidak mengubah isi Google Drive.',
    errNoFile: 'Pilih berkas foto terlebih dahulu.',
    errNotImage: 'Berkas harus berupa gambar (JPG, PNG, atau WebP).',
    errNoTitle: 'Isi judul singkat foto terlebih dahulu.',
    errBadYear: 'Masukkan tahun yang valid (misal: 1998 atau 2026).',
    savingBtn: 'Menyimpan...',
    uploadSaveBtn: 'Simpan ke arsip',

    // Guide modal
    guideTitle: 'Panduan penggunaan',
    guideSubtitle: 'Ringkasan singkat agar nyaman dipakai semua anggota keluarga.',
    guideItems: [
      {
        title: 'Jelajahi lewat 4 menu utama',
        desc: 'Gunakan Beranda untuk linimasa dan pencarian cepat, Album & Acara untuk koleksi momen, Orang untuk foto per anggota keluarga, dan Dekade untuk menelusuri tahun.',
      },
      {
        title: 'Tulis cerita & kenangan di setiap foto',
        desc: 'Ketuk foto apa saja untuk memperbesar, menandai siapa saja yang ada di foto, menambahkan lokasi, cerita, maupun komentar keluarga.',
      },
      {
        title: 'Unggah foto dengan mudah',
        desc: 'Tekan Unggah Foto di pojok kanan atas. Anda hanya perlu mengisi tahun dan judul singkat; kolom lain boleh dikosongkan.',
      },
      {
        title: 'Atur kenyamanan baca',
        desc: 'Buka menu Pengaturan untuk memperbesar ukuran teks, mengganti mode terang atau gelap, atau beralih bahasa ID/EN.',
      },
    ],
    guideCloseBtn: 'Tutup panduan',

    // Toasts
    toastSaved: 'Foto berhasil disimpan di perangkat ini.',
    toastDeleted: 'Foto berhasil dihapus.',
    toastStorySaved: 'Catatan foto berhasil disimpan.',
    toastCommentAdded: 'Kenangan berhasil ditambahkan.',
    toastDownloaded: 'Foto mulai diunduh.',
    toastOpenedDrive: 'Foto ukuran penuh dibuka di tab baru.',
    toastDownloadError: 'Foto gagal dibuka. Periksa koneksi internet Anda.',

    // Footer
    footerNote: 'Foto arsip disinkronkan dari Google Drive. Unggahan baru, cerita, tag nama, dan komentar disimpan di browser perangkat ini.',
    backToTop: 'Kembali ke atas',
    copyright: '© 2026 Keluarga Besar Oma & Opa',
  },
  en: {
    skipToContent: 'Skip to main content',
    navHome: 'Home',
    navAlbums: 'Albums',
    navPeople: 'People',
    navDecades: 'Decades',
    uploadCta: 'Upload Photo',
    settingsLabel: 'Display settings',
    menu: 'Menu',
    closeMenu: 'Close',
    close: 'Close',
    textSizeLabel: 'Text size',
    textSmall: 'Small',
    textNormal: 'Normal',
    textLarge: 'Large',
    themeLabel: 'Theme',
    themeLight: 'Light',
    themeDark: 'Dark',
    langLabel: 'Language',
    guide: 'Guide',
    lock: 'Lock album',

    // Lock screen
    lockTitle: 'Oma & Opa family photo archive',
    lockDesc: 'Enter the family password to open the shared album.',
    passwordLabel: 'Family password',
    passwordPlaceholder: 'Enter password',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    unlockBtn: 'Open album',
    wrongPass: 'Incorrect password. Check letter casing and numbers, then try again.',
    archiveSummaryLabel: 'items stored in the archive',
    photoUnit: 'photos',
    videoUnit: 'videos',
    albumUnit: 'albums',
    archiveLockNote: 'Album totals are shown here. Photos and videos remain hidden until unlocked.',

    // Media filter
    filterAllMedia: 'All',
    filterPhotos: 'Photos',
    filterVideos: 'Videos',
    videoBadge: 'Video',
    openFullVideo: 'Open in Google Drive',
    videoPlayerNote: 'Video playback uses Google Drive. Newly uploaded videos may take a moment while Drive processes them.',

    // Home
    homeTitle: 'Family timeline',
    searchLabel: 'Search family photos',
    searchPlaceholder: 'Search person, year, location, or story',
    clearSearch: 'Clear search',
    sortLabel: 'Sort photos',
    sortNewest: 'Newest first',
    sortOldest: 'Oldest first',
    openStoryBtn: 'Read story',
    jumpToAlbumBtn: 'Open album',
    resetFilters: 'Clear filters',
    allPhotosHeading: 'All photos & videos',
    showingCount: (shown, total, unit = 'items') => `Showing ${shown} of ${total} ${unit}`,
    loadMore: (count) => `Load ${count} more`,
    showAll: (remaining) => `Show all (${remaining})`,

    // Albums view
    albumsTitle: 'Albums & events',
    albumsSubtitle: 'Photo collections grouped by shared moments.',
    backToAlbums: 'Back to all albums',

    // People view
    peopleTitle: 'Family & people',
    peopleSubtitle: 'Browse photos by tagged family members.',
    addPersonLabel: 'Add family member name',
    addPersonPlaceholder: 'Example: Oma, Opa, Mom, Dad',
    addPersonBtn: 'Add name',
    peopleEmptyTitle: 'No family members tagged yet',
    peopleEmptyDesc: 'Add a name above, or open any photo to tag the people pictured in it.',
    peopleLocalNote: 'Names and photo tags are stored in this browser.',
    taggedPhotosHeading: (name) => `Photos with ${name}`,
    backToPeople: 'Back to people directory',
    personExistsErr: 'That name is already in the list.',
    personEmptyErr: 'Please enter a name first.',
    removePersonHint: 'Remove from directory',

    // Decades view
    decadesTitle: 'Decades & timeline',
    decadesSubtitle: 'Browse photos by era and year.',
    backToDecades: 'Back to all decades',

    // States
    loadingTitle: 'Loading family photo list...',
    emptyArchiveTitle: 'No photos here yet',
    emptyArchiveDesc: 'Upload a photo from your phone or computer to start filling this archive.',
    emptySearchTitle: 'No matching photos',
    emptySearchDesc: 'Try another keyword or clear filters to browse all photos.',
    fetchErrorMsg: 'Could not load the Google Drive list. Local uploads remain available.',
    retryLoad: 'Try again',
    thumbError: 'Image failed to load',
    lightboxError: 'Full-size photo failed to load. Try the Open full photo button.',

    // Lightbox
    prevPhoto: 'Previous',
    nextPhoto: 'Next',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    downloadBtn: 'Download original',
    openOriginalBtn: 'Open full photo',
    editInfoBtn: 'Edit',
    saveBtn: 'Save',
    cancelBtn: 'Cancel',
    fieldTitle: 'Title',
    fieldLocation: 'Location',
    locationPlaceholder: 'Example: Bandung',
    peopleInPhoto: 'People in this photo',
    addTagPlaceholder: 'Add name and press Enter',
    addTagBtn: 'Add',
    noPeopleTagged: 'No people tagged yet.',
    storyHeading: 'Story behind this photo',
    addStoryBtn: 'Add story',
    editStoryBtn: 'Edit story',
    storyPlaceholder: 'Write the story or memory behind this photo',
    noStoryYet: 'No story yet. Add a note so future generations know this moment.',
    commentsHeading: 'Family notes',
    noCommentsYet: 'No notes yet. Leave the first memory on this photo.',
    commentNameLabel: 'Your name',
    commentNamePlaceholder: 'Example: Rina',
    commentBodyLabel: 'Memory or note',
    commentBodyPlaceholder: 'Write a memory about this photo',
    commentSubmitBtn: 'Post note',
    commentErr: 'Please enter both your name and a note.',
    localMetaNote: 'Stories, tags, locations, and notes are stored in this browser.',
    sourceDrive: 'Google Drive',
    sourceLocal: 'This device',
    metaAlbum: 'Album',
    metaDate: 'Date',
    metaFile: 'File name',
    deletePhotoBtn: 'Delete local photo',
    confirmDeletePrompt: 'Permanently delete this local photo from your device?',
    confirmDelete: 'Delete',

    // Upload modal
    uploadTitle: 'Upload new photo',
    uploadSubtitle: 'Only the year and a short title are required. Everything else is optional.',
    dropzoneHeading: 'Choose photo from phone or computer',
    dropzoneSub: 'Drag a file here or press the button below.',
    pickPhotoBtn: 'Choose photo file',
    changePhotoBtn: 'Change photo',
    uploadTitleLabel: 'Short title (required)',
    uploadTitlePlaceholder: 'Example: Sunday lunch at home',
    uploadYearLabel: 'Year / approx. year (required)',
    uploadDateLabel: 'Exact date (optional)',
    uploadAlbumLabel: 'Album / event (optional)',
    uploadLocationLabel: 'Location (optional)',
    uploadLocationPlaceholder: 'Example: Bandung',
    uploadPeopleLabel: 'People pictured (optional)',
    uploadPeoplePlaceholder: 'Comma separated, e.g. Oma, Opa',
    uploadStoryLabel: 'Story behind the photo (optional)',
    uploadStoryPlaceholder: 'Short note about this moment',
    uploadNotice: 'Uploaded photos are stored in this browser and do not modify Google Drive.',
    errNoFile: 'Please choose a photo file first.',
    errNotImage: 'File must be an image (JPG, PNG, or WebP).',
    errNoTitle: 'Please enter a short photo title.',
    errBadYear: 'Please enter a valid year (e.g. 1998 or 2026).',
    savingBtn: 'Saving...',
    uploadSaveBtn: 'Save to archive',

    // Guide modal
    guideTitle: 'How to use',
    guideSubtitle: 'A quick guide for every member of the family.',
    guideItems: [
      {
        title: 'Explore through 4 views',
        desc: 'Use Home for the timeline and search, Albums for grouped events, People for tagged family members, and Decades to browse by year.',
      },
      {
        title: 'Add stories and memories',
        desc: 'Open any photo to zoom, tag people, set a location, write the story behind it, or leave a family note.',
      },
      {
        title: 'Simple uploads',
        desc: 'Select Upload Photo in the top right. Only the year and short title are required; all other fields are optional.',
      },
      {
        title: 'Reading comfort',
        desc: 'Open Display settings to adjust text size, switch between light and dark mode, or toggle ID/EN.',
      },
    ],
    guideCloseBtn: 'Close guide',

    // Toasts
    toastSaved: 'Photo saved in this browser.',
    toastDeleted: 'Photo deleted.',
    toastStorySaved: 'Photo details saved.',
    toastCommentAdded: 'Memory note added.',
    toastDownloaded: 'Download started.',
    toastOpenedDrive: 'Full-size photo opened in a new tab.',
    toastDownloadError: 'Could not open photo. Check your internet connection.',

    // Footer
    footerNote: 'Archive photos sync from Google Drive. New uploads, stories, tags, and notes are saved in this browser.',
    backToTop: 'Back to top',
    copyright: '© 2026 Oma & Opa Family',
  },
};

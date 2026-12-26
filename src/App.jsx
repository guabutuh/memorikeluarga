import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import localforage from 'localforage';
import {
  Search,
  X,
  ArrowLeft,
  AlertCircle,
  Check,
  Images,
  Users,
  RefreshCw,
  Plus,
  Trash2,
} from 'lucide-react';
import Header from './components/Header';
import LockScreen from './components/LockScreen';
import PhotoCard from './components/PhotoCard';
import LightboxDialog from './components/LightboxDialog';
import UploadDialog from './components/UploadDialog';
import GuideDialog from './components/GuideDialog';
import {
  COPY,
  applyPhotoMetadata,
  buildAlbumSummaries,
  buildDecadeGroups,
  formatPhotoDateLabel,
  getAlbumLabel,
  normalizeDrivePhotos,
  normalizeLocalPhotos,
  pickFlashbackPhoto,
} from './data/albumUtils';

const MASTER_PASSWORD = 'Multatuli19';
const PHOTOS_STORAGE_KEY = 'omaopa_dino_photos';
const META_STORAGE_KEY = 'omaopa_photo_meta_v1';
const PEOPLE_STORAGE_KEY = 'omaopa_people_v1';
const PAGE_SIZE = 24;

export default function App() {
  const [lang, setLang] = useState(() => localStorage.getItem('omaopa_lang') || 'id');
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [textSize, setTextSize] = useState(
    () => localStorage.getItem('omaopa_text_size') || 'normal'
  );

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [passError, setPassError] = useState(false);

  const [activeView, setActiveView] = useState('home'); // 'home' | 'albums' | 'people' | 'decades'
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [selectedYear, setSelectedYear] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [mediaFilter, setMediaFilter] = useState('all'); // 'all' | 'image' | 'video'
  const [sortOrder, setSortOrder] = useState('newest');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [rawPhotos, setRawPhotos] = useState([]);
  const [photoMeta, setPhotoMeta] = useState({});
  const [peopleList, setPeopleList] = useState([]);
  const [newPersonName, setNewPersonName] = useState('');
  const [newPersonErr, setNewPersonErr] = useState('');

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(false);

  const [lightboxPhotoId, setLightboxPhotoId] = useState(null);
  const [showUpload, setShowUpload] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const d = COPY[lang] || COPY.id;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem('omaopa_lang', lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.setAttribute('data-text-size', textSize);
    localStorage.setItem('omaopa_text_size', textSize);
  }, [textSize]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message, tone = 'ok') => {
    setToast({ message, tone });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3600);
  }, []);

  const loadArchive = useCallback(async () => {
    setLoading(true);
    setFetchError(false);

    let localPhotos = [];
    try {
      const [savedPhotos, savedMeta, savedPeople] = await Promise.all([
        localforage.getItem(PHOTOS_STORAGE_KEY),
        localforage.getItem(META_STORAGE_KEY),
        localforage.getItem(PEOPLE_STORAGE_KEY),
      ]);
      localPhotos = normalizeLocalPhotos(savedPhotos || []);
      if (savedMeta && typeof savedMeta === 'object') setPhotoMeta(savedMeta);
      if (Array.isArray(savedPeople)) setPeopleList(savedPeople);
    } catch {
      localPhotos = [];
    }

    try {
      const res = await fetch(`/photos.json?t=${Date.now()}`);
      if (!res.ok) throw new Error('Failed to load photos.json');
      const data = await res.json();
      const drivePhotos = normalizeDrivePhotos(data.photos || []);
      setRawPhotos([...localPhotos, ...drivePhotos]);
    } catch {
      setFetchError(true);
      setRawPhotos(localPhotos);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadArchive();
  }, [loadArchive]);

  // Merge user-saved stories, tags, locations, and comments onto all photos
  const allPhotos = useMemo(
    () => rawPhotos.map((p) => applyPhotoMetadata(p, photoMeta, lang)),
    [rawPhotos, photoMeta, lang]
  );

  const albumSummaries = useMemo(
    () => buildAlbumSummaries(allPhotos, lang),
    [allPhotos, lang]
  );

  const decadeGroups = useMemo(
    () => buildDecadeGroups(allPhotos, lang),
    [allPhotos, lang]
  );

  const flashback = useMemo(
    () => pickFlashbackPhoto(allPhotos, lang),
    [allPhotos, lang]
  );

  // Build people directory combining manually added names and tagged names
  const peopleDirectory = useMemo(() => {
    const map = new Map();
    for (const name of peopleList) {
      map.set(name.toLowerCase(), { name, count: 0, coverPhoto: null });
    }
    for (const p of allPhotos) {
      for (const person of p.people || []) {
        const key = person.toLowerCase();
        const entry = map.get(key) || { name: person, count: 0, coverPhoto: null };
        entry.count += 1;
        if (!entry.coverPhoto) entry.coverPhoto = p;
        map.set(key, entry);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [peopleList, allPhotos]);

  // Base context pool before media-type filter (so filter pill counts stay accurate)
  const scopedPhotos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allPhotos.filter((photo) => {
      if (activeView === 'albums' && selectedAlbum && photo.albumKey !== selectedAlbum) {
        return false;
      }
      if (
        activeView === 'people' &&
        selectedPerson &&
        !(photo.people || []).some((n) => n.toLowerCase() === selectedPerson.toLowerCase())
      ) {
        return false;
      }
      if (activeView === 'decades' && selectedYear !== null) {
        if (selectedYear === 'unknown' && photo.year !== null) return false;
        if (selectedYear !== 'unknown' && photo.year !== Number(selectedYear)) return false;
      }

      if (!query) return true;

      const haystack = [
        photo.displayTitle,
        photo.rawName,
        photo.fileName,
        photo.desc,
        photo.location,
        getAlbumLabel(photo.albumKey, lang),
        photo.createdTime,
        photo.year ? String(photo.year) : '',
        photo.mediaType === 'video' ? 'video' : 'foto photo',
        ...(photo.people || []),
        ...(photo.comments || []).map((c) => `${c.author} ${c.text}`),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [allPhotos, activeView, selectedAlbum, selectedPerson, selectedYear, searchQuery, lang]);

  const scopedVideoCount = useMemo(
    () => scopedPhotos.filter((p) => p.mediaType === 'video').length,
    [scopedPhotos]
  );
  const scopedImageCount = scopedPhotos.length - scopedVideoCount;

  const totalVideoCount = useMemo(
    () => allPhotos.filter((p) => p.mediaType === 'video').length,
    [allPhotos]
  );
  const totalImageCount = allPhotos.length - totalVideoCount;

  const formatCounts = (imgCount, vidCount) => {
    if (vidCount > 0) return `${imgCount} ${d.photoUnit} • ${vidCount} ${d.videoUnit}`;
    return `${imgCount} ${d.photoUnit}`;
  };

  // Filtered by media type and sorted
  const filteredPhotos = useMemo(() => {
    const matched = scopedPhotos.filter((photo) => {
      if (mediaFilter === 'video') return photo.mediaType === 'video';
      if (mediaFilter === 'image') return photo.mediaType !== 'video';
      return true;
    });

    return [...matched].sort((a, b) =>
      sortOrder === 'oldest' ? a.timestamp - b.timestamp : b.timestamp - a.timestamp
    );
  }, [scopedPhotos, mediaFilter, sortOrder]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeView, selectedAlbum, selectedPerson, selectedYear, searchQuery, mediaFilter, sortOrder]);

  const visiblePhotos = useMemo(
    () => filteredPhotos.slice(0, visibleCount),
    [filteredPhotos, visibleCount]
  );

  // Lightbox lookup falls back to allPhotos so spotlight card always opens cleanly
  const lightboxPool = useMemo(() => {
    if (!lightboxPhotoId) return filteredPhotos;
    if (filteredPhotos.some((p) => p.id === lightboxPhotoId)) return filteredPhotos;
    return allPhotos;
  }, [lightboxPhotoId, filteredPhotos, allPhotos]);

  const lightboxIndex = lightboxPhotoId
    ? lightboxPool.findIndex((p) => p.id === lightboxPhotoId)
    : -1;
  const lightboxPhoto = lightboxIndex >= 0 ? lightboxPool[lightboxIndex] : null;

  const handleUnlock = (input) => {
    if (input === MASTER_PASSWORD) {
      setIsUnlocked(true);
      setPassError(false);
    } else {
      setPassError(true);
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    setLightboxPhotoId(null);
    setShowUpload(false);
    setShowGuide(false);
  };

  const handleNavigate = (viewId) => {
    setActiveView(viewId);
    setMediaFilter('all');
    if (viewId !== 'albums') setSelectedAlbum(null);
    if (viewId !== 'people') setSelectedPerson(null);
    if (viewId !== 'decades') setSelectedYear(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateMeta = async (photoId, patch, maybeAddPerson) => {
    const nextMeta = {
      ...photoMeta,
      [photoId]: {
        ...(photoMeta[photoId] || {}),
        ...patch,
      },
    };
    setPhotoMeta(nextMeta);
    await localforage.setItem(META_STORAGE_KEY, nextMeta);

    if (maybeAddPerson) {
      const exists = peopleList.some((n) => n.toLowerCase() === maybeAddPerson.toLowerCase());
      if (!exists) {
        const nextPeople = [...peopleList, maybeAddPerson];
        setPeopleList(nextPeople);
        await localforage.setItem(PEOPLE_STORAGE_KEY, nextPeople);
      }
    }
    showToast(d.toastStorySaved, 'ok');
  };

  const handleAddComment = async (photoId, { author, text }) => {
    const existing = photoMeta[photoId]?.comments || [];
    const stamp = formatPhotoDateLabel(
      { dateObj: new Date(), datePrecision: 'day' },
      lang
    );
    const nextComments = [
      ...existing,
      { id: `c_${Date.now()}`, author, text, createdAt: stamp },
    ];
    const nextMeta = {
      ...photoMeta,
      [photoId]: {
        ...(photoMeta[photoId] || {}),
        comments: nextComments,
      },
    };
    setPhotoMeta(nextMeta);
    await localforage.setItem(META_STORAGE_KEY, nextMeta);
    showToast(d.toastCommentAdded, 'ok');
  };

  const handleSaveUpload = async (payload) => {
    const newEntry = {
      id: `local_${Date.now()}`,
      name: payload.name,
      year: payload.year,
      date: payload.date,
      albumKey: payload.albumKey,
      location: payload.location,
      people: payload.people,
      desc: payload.desc,
      fileName: payload.fileName,
      dataUrl: payload.dataUrl,
      source: 'local',
    };

    const normalizedNew = normalizeLocalPhotos([newEntry])[0];
    const nextRaw = [normalizedNew, ...rawPhotos];
    setRawPhotos(nextRaw);

    const localOnly = nextRaw
      .filter((p) => p.source === 'local')
      .map((p) => ({
        id: p.id,
        name: p.rawName,
        year: p.year,
        date: p.createdTime,
        albumKey: p.albumKey,
        location: p.location,
        people: p.people,
        desc: p.desc,
        fileName: p.fileName,
        dataUrl: p.src,
        source: 'local',
      }));
    await localforage.setItem(PHOTOS_STORAGE_KEY, localOnly);

    // Ensure tagged people appear in the directory right away
    if (payload.people?.length) {
      const merged = [...peopleList];
      for (const name of payload.people) {
        if (!merged.some((n) => n.toLowerCase() === name.toLowerCase())) merged.push(name);
      }
      setPeopleList(merged);
      await localforage.setItem(PEOPLE_STORAGE_KEY, merged);
    }

    showToast(d.toastSaved, 'ok');
  };

  const handleDeleteLocal = async (id) => {
    const nextRaw = rawPhotos.filter((p) => p.id !== id);
    setRawPhotos(nextRaw);

    const localOnly = nextRaw
      .filter((p) => p.source === 'local')
      .map((p) => ({
        id: p.id,
        name: p.rawName,
        year: p.year,
        date: p.createdTime,
        albumKey: p.albumKey,
        location: p.location,
        people: p.people,
        desc: p.desc,
        fileName: p.fileName,
        dataUrl: p.src,
        source: 'local',
      }));
    await localforage.setItem(PHOTOS_STORAGE_KEY, localOnly);
    setLightboxPhotoId(null);
    showToast(d.toastDeleted, 'ok');
  };

  const handleAddPerson = async (e) => {
    e.preventDefault();
    const name = newPersonName.trim();
    if (!name) {
      setNewPersonErr(d.personEmptyErr);
      return;
    }
    if (peopleDirectory.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      setNewPersonErr(d.personExistsErr);
      return;
    }
    setNewPersonErr('');
    const next = [...peopleList, name];
    setPeopleList(next);
    setNewPersonName('');
    await localforage.setItem(PEOPLE_STORAGE_KEY, next);
  };

  const handleRemovePersonFromDir = async (name) => {
    const next = peopleList.filter((n) => n.toLowerCase() !== name.toLowerCase());
    setPeopleList(next);
    await localforage.setItem(PEOPLE_STORAGE_KEY, next);
  };

  const handleDownload = (photo) => {
    try {
      if (photo.source === 'local' && photo.src?.startsWith('data:')) {
        const a = document.createElement('a');
        a.href = photo.src;
        a.download = `${photo.rawName || 'omaopa-photo'}.jpg`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast(d.toastDownloaded, 'ok');
      } else {
        window.open(photo.src, '_blank', 'noopener,noreferrer');
        showToast(d.toastOpenedDrive, 'ok');
      }
    } catch {
      showToast(d.toastDownloadError, 'error');
    }
  };

  const remainingCount = Math.max(0, filteredPhotos.length - visiblePhotos.length);
  const nextBatch = Math.min(PAGE_SIZE, remainingCount);

  const renderMediaFilter = () => {
    if (scopedVideoCount === 0 && mediaFilter === 'all') return null;
    const opts = [
      { id: 'all', label: d.filterAllMedia, count: scopedPhotos.length },
      { id: 'image', label: d.filterPhotos, count: scopedImageCount },
      { id: 'video', label: d.filterVideos, count: scopedVideoCount },
    ];
    return (
      <div className="media-filter-group" role="group" aria-label={d.filterAllMedia}>
        {opts.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className="media-filter-btn"
            aria-pressed={mediaFilter === opt.id}
            onClick={() => setMediaFilter(opt.id)}
          >
            <span>{opt.label}</span>
            <span className="media-filter-count">{opt.count}</span>
          </button>
        ))}
      </div>
    );
  };

  const renderPhotoGrid = (photosToShow) => (
    <>
      {loading ? (
        <div role="status" aria-label={d.loadingTitle}>
          <p className="page-subtitle" style={{ marginBottom: 16 }}>
            {d.loadingTitle}
          </p>
          <div className="skeleton-grid">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton-card" aria-hidden="true">
                <div className="skeleton-img" />
                <div className="skeleton-line" />
              </div>
            ))}
          </div>
        </div>
      ) : photosToShow.length === 0 ? (
        <div className="state-panel">
          <Images size={28} strokeWidth={1.5} className="state-icon" aria-hidden="true" />
          <h2 className="state-title">
            {searchQuery.trim() ? d.emptySearchTitle : d.emptyArchiveTitle}
          </h2>
          <p className="state-desc">
            {searchQuery.trim() ? d.emptySearchDesc : d.emptyArchiveDesc}
          </p>
          <div className="state-actions">
            {searchQuery.trim() ? (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSearchQuery('')}
              >
                {d.resetFilters}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowUpload(true)}
              >
                <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>{d.uploadCta}</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="polaroid-masonry">
            {photosToShow.slice(0, visibleCount).map((photo) => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                lang={lang}
                d={d}
                onOpen={(selected) => setLightboxPhotoId(selected.id)}
              />
            ))}
          </div>

          {photosToShow.length > PAGE_SIZE && (
            <div className="load-more-bar">
              <span className="load-more-meta tabular">
                {d.showingCount(
                  Math.min(visibleCount, photosToShow.length),
                  photosToShow.length,
                  mediaFilter === 'video'
                    ? d.videoUnit
                    : mediaFilter === 'image'
                      ? d.photoUnit
                      : lang === 'id'
                        ? 'item'
                        : 'items'
                )}
              </span>
              {photosToShow.length > visibleCount && (
                <div className="load-more-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  >
                    {d.loadMore(nextBatch)}
                  </button>
                  {remainingCount > PAGE_SIZE && (
                    <button
                      type="button"
                      className="btn btn-quiet"
                      onClick={() => setVisibleCount(photosToShow.length)}
                    >
                      {d.showAll(remainingCount)}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </>
  );

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        {d.skipToContent}
      </a>

      <Header
        d={d}
        activeView={activeView}
        onNavigate={handleNavigate}
        isUnlocked={isUnlocked}
        onOpenUpload={() => setShowUpload(true)}
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'id' ? 'en' : 'id'))}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        textSize={textSize}
        onChangeTextSize={setTextSize}
        onOpenGuide={() => setShowGuide(true)}
        onLock={handleLock}
      />

      {!isUnlocked ? (
        <LockScreen
          d={d}
          lang={lang}
          onUnlock={handleUnlock}
          passError={passError}
          albumSummaries={albumSummaries}
          totalPhotos={allPhotos.length}
          loading={loading}
        />
      ) : (
        <>
          <main id="main-content" className="page-main">
            <div className="container enter-content">
              {fetchError && (
                <div role="alert" className="notice-banner">
                  <span className="notice-text">
                    <AlertCircle size={18} strokeWidth={1.5} aria-hidden="true" />
                    <span>{d.fetchErrorMsg}</span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={loadArchive}
                  >
                    <RefreshCw size={15} strokeWidth={1.5} aria-hidden="true" />
                    <span>{d.retryLoad}</span>
                  </button>
                </div>
              )}

              {/* VIEW 1: BERANDA (LINIMASA) */}
              {activeView === 'home' && (
                <>
                  <div className="page-head-row">
                    <div>
                      <h1 className="page-title">{d.homeTitle}</h1>
                      <p className="page-subtitle tabular">
                        {formatCounts(totalImageCount, totalVideoCount)} • {albumSummaries.length} {d.albumUnit}
                      </p>
                    </div>
                  </div>

                  {/* Honest flashback spotlight (only when not actively searching) */}
                  {!loading && flashback && !searchQuery.trim() && (
                    <section className="spotlight-card" aria-label={flashback.tag}>
                      <div className="spotlight-media">
                        <button
                          type="button"
                          className="spotlight-img-btn"
                          onClick={() => setLightboxPhotoId(flashback.photo.id)}
                          aria-label={flashback.photo.displayTitle}
                        >
                          <img
                            src={flashback.photo.thumbSrc}
                            alt={flashback.photo.displayTitle}
                            width="640"
                            height="400"
                            fetchPriority="high"
                            referrerPolicy="no-referrer"
                            className="spotlight-img"
                          />
                        </button>
                      </div>
                      <div className="spotlight-body">
                        <div>
                          <span className="tag">{flashback.tag}</span>
                        </div>
                        <h2 className="spotlight-title">{flashback.photo.displayTitle}</h2>
                        <p className="spotlight-meta">
                          {formatPhotoDateLabel(flashback.photo, lang)} •{' '}
                          {getAlbumLabel(flashback.photo.albumKey, lang)} • {flashback.subNote}
                        </p>
                        {flashback.photo.desc && (
                          <p className="spotlight-desc">{flashback.photo.desc}</p>
                        )}
                        <div className="spotlight-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => setLightboxPhotoId(flashback.photo.id)}
                          >
                            {d.openStoryBtn}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => {
                              setSelectedAlbum(flashback.photo.albumKey);
                              setActiveView('albums');
                            }}
                          >
                            {d.jumpToAlbumBtn}
                          </button>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* Big Unified Search + Sort */}
                  <div className="search-section">
                    <div className="search-wrap">
                      <label htmlFor="archive-search" className="sr-only">
                        {d.searchLabel}
                      </label>
                      <Search
                        size={18}
                        strokeWidth={1.5}
                        className="search-icon"
                        aria-hidden="true"
                      />
                      <input
                        id="archive-search"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={d.searchPlaceholder}
                        className={`input search-input-lg${searchQuery ? ' has-value' : ''}`}
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          className="search-clear"
                          aria-label={d.clearSearch}
                          onClick={() => setSearchQuery('')}
                        >
                          <X size={16} strokeWidth={1.5} aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <label htmlFor="archive-sort" className="sr-only">
                      {d.sortLabel}
                    </label>
                    <select
                      id="archive-sort"
                      value={sortOrder}
                      onChange={(e) => setSortOrder(e.target.value)}
                      className="select sort-select"
                    >
                      <option value="newest">{d.sortNewest}</option>
                      <option value="oldest">{d.sortOldest}</option>
                    </select>
                  </div>

                  <div className="feed-header-row">
                    <h2 className="section-title">{d.allPhotosHeading}</h2>
                    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                      {renderMediaFilter()}
                      {searchQuery.trim() && (
                        <button
                          type="button"
                          className="btn btn-text btn-sm"
                          onClick={() => {
                            setSearchQuery('');
                            setMediaFilter('all');
                          }}
                        >
                          {d.resetFilters}
                        </button>
                      )}
                    </div>
                  </div>

                  {renderPhotoGrid(filteredPhotos)}
                </>
              )}

              {/* VIEW 2: ALBUM & ACARA */}
              {activeView === 'albums' && (
                <>
                  {!selectedAlbum ? (
                    <>
                      <div className="page-head-row">
                        <div>
                          <h1 className="page-title">{d.albumsTitle}</h1>
                          <p className="page-subtitle">{d.albumsSubtitle}</p>
                        </div>
                      </div>

                      <div className="album-grid">
                        {albumSummaries.map((album) => (
                          <button
                            key={album.key}
                            type="button"
                            className="album-card"
                            onClick={() => setSelectedAlbum(album.key)}
                          >
                            {album.coverPhoto && (
                              <img
                                src={album.coverPhoto.thumbSrc}
                                alt={album.label}
                                width="640"
                                height="480"
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                className="album-cover"
                              />
                            )}
                            <div className="album-body">
                              <span className="album-title">{album.label}</span>
                              <div className="album-meta-row">
                                <span className="tabular">
                                  {formatCounts(album.imageCount, album.videoCount)}
                                </span>
                                {album.dateRange && <span className="tag">{album.dateRange}</span>}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ marginBottom: 16 }}>
                        <button
                          type="button"
                          className="btn btn-text btn-sm"
                          style={{ paddingInline: 4 }}
                          onClick={() => setSelectedAlbum(null)}
                        >
                          <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
                          <span>{d.backToAlbums}</span>
                        </button>
                      </div>
                      <div className="page-head-row">
                        <div>
                          <h1 className="page-title">{getAlbumLabel(selectedAlbum, lang)}</h1>
                          <p className="page-subtitle tabular">
                            {formatCounts(scopedImageCount, scopedVideoCount)}
                          </p>
                        </div>
                        {renderMediaFilter()}
                      </div>
                      {renderPhotoGrid(filteredPhotos)}
                    </>
                  )}
                </>
              )}

              {/* VIEW 3: SILSILAH & ORANG */}
              {activeView === 'people' && (
                <>
                  {!selectedPerson ? (
                    <>
                      <div className="page-head-row">
                        <div>
                          <h1 className="page-title">{d.peopleTitle}</h1>
                          <p className="page-subtitle">{d.peopleSubtitle}</p>
                        </div>
                      </div>

                      <div className="people-add-card">
                        <form onSubmit={handleAddPerson} className="people-add-form" noValidate>
                          <div className="field">
                            <label htmlFor="new-person-input" className="field-label">
                              {d.addPersonLabel}
                            </label>
                            <input
                              id="new-person-input"
                              type="text"
                              value={newPersonName}
                              onChange={(e) => setNewPersonName(e.target.value)}
                              placeholder={d.addPersonPlaceholder}
                              className="input"
                            />
                          </div>
                          <button type="submit" className="btn btn-primary">
                            <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
                            <span>{d.addPersonBtn}</span>
                          </button>
                        </form>
                        {newPersonErr && (
                          <div role="alert" className="form-error" style={{ marginTop: 12 }}>
                            <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" />
                            <span>{newPersonErr}</span>
                          </div>
                        )}
                        <p className="field-hint" style={{ marginTop: 12 }}>
                          {d.peopleLocalNote}
                        </p>
                      </div>

                      {peopleDirectory.length === 0 ? (
                        <div className="state-panel">
                          <Users size={28} strokeWidth={1.5} className="state-icon" aria-hidden="true" />
                          <h2 className="state-title">{d.peopleEmptyTitle}</h2>
                          <p className="state-desc">{d.peopleEmptyDesc}</p>
                        </div>
                      ) : (
                        <div className="people-grid">
                          {peopleDirectory.map((person) => (
                            <div key={person.name} style={{ position: 'relative' }}>
                              <button
                                type="button"
                                className="person-card btn-full"
                                onClick={() => setSelectedPerson(person.name)}
                              >
                                <span className="person-avatar" aria-hidden="true">
                                  {person.coverPhoto ? (
                                    <img src={person.coverPhoto.thumbSrc} alt="" width="48" height="48" referrerPolicy="no-referrer" />
                                  ) : (
                                    person.name.charAt(0).toUpperCase()
                                  )}
                                </span>
                                <span style={{ minWidth: 0, flex: 1 }}>
                                  <span className="person-name" style={{ display: 'block' }}>
                                    {person.name}
                                  </span>
                                  <span className="person-count tabular">
                                    {person.count} {d.photoUnit}
                                  </span>
                                </span>
                              </button>
                              {person.count === 0 && (
                                <button
                                  type="button"
                                  className="btn btn-text btn-icon"
                                  style={{ position: 'absolute', top: 6, right: 6 }}
                                  aria-label={`${d.removePersonHint}: ${person.name}`}
                                  onClick={() => handleRemovePersonFromDir(person.name)}
                                >
                                  <Trash2 size={15} strokeWidth={1.5} aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div style={{ marginBottom: 16 }}>
                        <button
                          type="button"
                          className="btn btn-text btn-sm"
                          style={{ paddingInline: 4 }}
                          onClick={() => setSelectedPerson(null)}
                        >
                          <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
                          <span>{d.backToPeople}</span>
                        </button>
                      </div>
                      <div className="page-head-row">
                        <div>
                          <h1 className="page-title">{d.taggedPhotosHeading(selectedPerson)}</h1>
                          <p className="page-subtitle tabular">
                            {formatCounts(scopedImageCount, scopedVideoCount)}
                          </p>
                        </div>
                        {renderMediaFilter()}
                      </div>
                      {renderPhotoGrid(filteredPhotos)}
                    </>
                  )}
                </>
              )}

              {/* VIEW 4: DEKADE (ARSIP WAKTU) */}
              {activeView === 'decades' && (
                <>
                  {selectedYear === null ? (
                    <>
                      <div className="page-head-row">
                        <div>
                          <h1 className="page-title">{d.decadesTitle}</h1>
                          <p className="page-subtitle">{d.decadesSubtitle}</p>
                        </div>
                      </div>

                      <div className="decade-stack">
                        {decadeGroups.map((dec) => (
                          <section key={dec.key} className="decade-block">
                            <div className="decade-header">
                              <h2 className="decade-title">{dec.label}</h2>
                              <span className="tag tabular">
                                {dec.count} item
                              </span>
                            </div>

                            <div className="year-grid">
                              {dec.years.map((yr) => (
                                <button
                                  key={yr.key}
                                  type="button"
                                  className="year-card"
                                  onClick={() => setSelectedYear(yr.key)}
                                >
                                  {yr.coverPhoto && (
                                    <img
                                      src={yr.coverPhoto.thumbSrc}
                                      alt={yr.year ? String(yr.year) : dec.label}
                                      width="96"
                                      height="76"
                                      loading="lazy"
                                      referrerPolicy="no-referrer"
                                      className="year-thumb"
                                    />
                                  )}
                                  <div>
                                    <div className="year-label tabular">
                                      {yr.year || dec.label}
                                    </div>
                                    <div className="year-count tabular">
                                      {formatCounts(yr.imageCount, yr.videoCount)}
                                    </div>
                                  </div>
                                </button>
                              ))}
                            </div>
                          </section>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={{ marginBottom: 16 }}>
                        <button
                          type="button"
                          className="btn btn-text btn-sm"
                          style={{ paddingInline: 4 }}
                          onClick={() => setSelectedYear(null)}
                        >
                          <ArrowLeft size={16} strokeWidth={1.5} aria-hidden="true" />
                          <span>{d.backToDecades}</span>
                        </button>
                      </div>
                      <div className="page-head-row">
                        <div>
                          <h1 className="page-title tabular">
                            {selectedYear === 'unknown' ? d.decadesTitle : selectedYear}
                          </h1>
                          <p className="page-subtitle tabular">
                            {formatCounts(scopedImageCount, scopedVideoCount)}
                          </p>
                        </div>
                        {renderMediaFilter()}
                      </div>
                      {renderPhotoGrid(filteredPhotos)}
                    </>
                  )}
                </>
              )}
            </div>
          </main>

          <footer className="site-footer">
            <div className="container">
              <div className="footer-inner">
                <div>
                  <span className="footer-brand">OmaOpa</span>
                  <p className="footer-note">{d.footerNote}</p>
                  <p className="footer-note">{d.copyright}</p>
                </div>
                <div className="footer-links">
                  <button
                    type="button"
                    className="btn btn-quiet btn-sm"
                    onClick={() => setShowGuide(true)}
                  >
                    {d.guide}
                  </button>
                  <a href="#main-content" className="btn btn-text btn-sm">
                    {d.backToTop}
                  </a>
                </div>
              </div>
            </div>
          </footer>

          <LightboxDialog
            photo={lightboxPhoto}
            index={lightboxIndex}
            total={lightboxPool.length}
            lang={lang}
            d={d}
            onClose={() => setLightboxPhotoId(null)}
            onPrev={() => {
              if (lightboxIndex > 0) setLightboxPhotoId(lightboxPool[lightboxIndex - 1].id);
            }}
            onNext={() => {
              if (lightboxIndex < lightboxPool.length - 1) {
                setLightboxPhotoId(lightboxPool[lightboxIndex + 1].id);
              }
            }}
            onDownload={handleDownload}
            onDelete={handleDeleteLocal}
            onUpdateMeta={handleUpdateMeta}
            onAddComment={handleAddComment}
            onSelectPerson={(person) => {
              setActiveView('people');
              setSelectedPerson(person);
            }}
          />

          <UploadDialog
            open={showUpload}
            d={d}
            lang={lang}
            defaultAlbum={selectedAlbum}
            onClose={() => setShowUpload(false)}
            onSave={handleSaveUpload}
          />

          <GuideDialog open={showGuide} d={d} onClose={() => setShowGuide(false)} />
        </>
      )}

      {toast && (
        <div role="status" aria-live="polite" className="toast">
          <span className="toast-body">
            {toast.tone === 'error' ? (
              <AlertCircle size={18} strokeWidth={1.5} className="toast-error" aria-hidden="true" />
            ) : (
              <Check size={18} strokeWidth={1.5} className="toast-ok" aria-hidden="true" />
            )}
            <span>{toast.message}</span>
          </span>
          <button
            type="button"
            className="btn btn-text btn-icon"
            aria-label={d.close}
            onClick={() => setToast(null)}
          >
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

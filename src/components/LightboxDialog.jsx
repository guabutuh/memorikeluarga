import { useEffect, useRef, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Download,
  ExternalLink,
  Trash2,
  ImageOff,
  Plus,
  Pencil,
  AlertCircle,
} from 'lucide-react';
import { formatPhotoDateLabel, getAlbumLabel } from '../data/albumUtils';

export default function LightboxDialog({
  photo,
  index,
  total,
  lang,
  d,
  onClose,
  onPrev,
  onNext,
  onDownload,
  onDelete,
  onUpdateMeta,
  onAddComment,
  onSelectPerson,
}) {
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);

  const [imgStatus, setImgStatus] = useState({ id: null, state: 'loading' });
  const [zoomed, setZoomed] = useState(false);

  const [editingInfo, setEditingInfo] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftLocation, setDraftLocation] = useState('');

  const [editingStory, setEditingStory] = useState(false);
  const [draftStory, setDraftStory] = useState('');

  const [tagInput, setTagInput] = useState('');
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentBody, setCommentBody] = useState('');
  const [commentErr, setCommentErr] = useState('');

  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const isOpen = Boolean(photo);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      triggerRef.current = document.activeElement;
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
      if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
        triggerRef.current.focus();
      }
      triggerRef.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    setZoomed(false);
    setEditingInfo(false);
    setEditingStory(false);
    setConfirmingDelete(false);
    setCommentErr('');
    setTagInput('');
  }, [photo?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft' && index > 0) {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'ArrowRight' && index < total - 1) {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, index, total, onPrev, onNext]);

  const isVideo = photo?.mediaType === 'video';
  const imgState =
    photo?.source === 'local'
      ? 'loaded'
      : imgStatus.id === photo?.id
        ? imgStatus.state
        : 'loading';

  const startEditInfo = () => {
    setDraftTitle(photo.displayTitle || '');
    setDraftLocation(photo.location || '');
    setEditingInfo(true);
  };

  const saveEditInfo = async (e) => {
    e.preventDefault();
    await onUpdateMeta(photo.id, {
      title: draftTitle.trim(),
      location: draftLocation.trim(),
    });
    setEditingInfo(false);
  };

  const startEditStory = () => {
    setDraftStory(photo.desc || '');
    setEditingStory(true);
  };

  const saveEditStory = async (e) => {
    e.preventDefault();
    await onUpdateMeta(photo.id, { desc: draftStory.trim() });
    setEditingStory(false);
  };

  const handleAddTag = async (e) => {
    e.preventDefault();
    const name = tagInput.trim();
    if (!name) return;
    const current = photo.people || [];
    if (current.some((p) => p.toLowerCase() === name.toLowerCase())) {
      setTagInput('');
      return;
    }
    await onUpdateMeta(photo.id, { people: [...current, name] }, name);
    setTagInput('');
  };

  const handleRemoveTag = async (nameToRemove) => {
    const next = (photo.people || []).filter((p) => p !== nameToRemove);
    await onUpdateMeta(photo.id, { people: next });
  };

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentAuthor.trim() || !commentBody.trim()) {
      setCommentErr(d.commentErr);
      return;
    }
    setCommentErr('');
    await onAddComment(photo.id, {
      author: commentAuthor.trim(),
      text: commentBody.trim(),
    });
    setCommentBody('');
  };

  const dateText = photo ? formatPhotoDateLabel(photo, lang) : '';
  const albumLabel = photo ? getAlbumLabel(photo.albumKey, lang) : '';

  return (
    <dialog
      ref={dialogRef}
      className="dialog dialog-lightbox"
      aria-labelledby="lightbox-photo-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      {photo && (
        <div className="lightbox-split">
          {/* LEFT 65%: Photo Stage */}
          <div className="lightbox-left">
            <div className="lightbox-toolbar">
              <span className="lightbox-pos">
                {lang === 'id' ? `${index + 1} dari ${total}` : `${index + 1} of ${total}`}
              </span>
              <div className="lightbox-tools">
                {!isVideo && (
                  <button
                    type="button"
                    className="btn btn-quiet btn-sm"
                    aria-pressed={zoomed}
                    onClick={() => setZoomed((prev) => !prev)}
                  >
                    {zoomed ? (
                      <ZoomOut size={16} strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <ZoomIn size={16} strokeWidth={1.5} aria-hidden="true" />
                    )}
                    <span>{zoomed ? d.zoomOut : d.zoomIn}</span>
                  </button>
                )}
                <a
                  href={photo.downloadUrl}
                  download={photo.source === 'local' ? photo.fileName || `${photo.rawName || 'omaopa'}.jpg` : undefined}
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-sm"
                  onClick={() => onDownload(photo)}
                >
                  <Download size={16} strokeWidth={1.6} aria-hidden="true" />
                  <span>{isVideo ? d.downloadVideoBtn : d.downloadPhotoBtn}</span>
                </a>
              </div>
            </div>

            <div className="lightbox-canvas">
              {isVideo ? (
                <div className="lightbox-video-wrap">
                  <iframe
                    key={photo.id}
                    src={photo.previewSrc}
                    title={photo.displayTitle}
                    allow="autoplay; fullscreen"
                    allowFullScreen
                    className="lightbox-video"
                  />
                </div>
              ) : imgState === 'error' ? (
                <div className="polaroid-fallback">
                  <ImageOff size={28} strokeWidth={1.5} aria-hidden="true" />
                  <span>{d.lightboxError}</span>
                </div>
              ) : (
                <>
                  {imgState === 'loading' && photo.thumbSrc && photo.source === 'drive' && (
                    <img
                      src={photo.thumbSrc}
                      alt=""
                      aria-hidden="true"
                      width="640"
                      height="480"
                      referrerPolicy="no-referrer"
                      className={`lightbox-img${zoomed ? ' zoomed' : ''}`}
                      style={{ position: 'absolute', opacity: 0.94 }}
                    />
                  )}
                  <img
                    key={photo.id}
                    src={photo.src}
                    alt={photo.displayTitle}
                    width="1600"
                    height="1200"
                    referrerPolicy="no-referrer"
                    className={`lightbox-img${zoomed ? ' zoomed' : ''}`}
                    style={{ position: 'relative', opacity: imgState === 'loaded' ? 1 : 0 }}
                    onClick={() => setZoomed((prev) => !prev)}
                    onLoad={() => setImgStatus({ id: photo.id, state: 'loaded' })}
                    onError={() => setImgStatus({ id: photo.id, state: 'error' })}
                  />
                </>
              )}
            </div>

            <div className="lightbox-bottom-bar">
              <div className="lightbox-nav-group">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onPrev}
                  disabled={index <= 0}
                >
                  <ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>{d.prevPhoto}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={onNext}
                  disabled={index >= total - 1}
                >
                  <span>{d.nextPhoto}</span>
                  <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
              <span className="field-hint">
                {isVideo && photo.durationLabel ? `${d.videoBadge} • ${photo.durationLabel}` : albumLabel}
              </span>
            </div>
          </div>

          {/* RIGHT 35%: Story & Comments Panel */}
          <div className="lightbox-right">
            <div className="story-head">
              <div className="story-head-top">
                {!editingInfo ? (
                  <h2 id="lightbox-photo-title" className="story-title">
                    {photo.displayTitle}
                  </h2>
                ) : (
                  <h2 id="lightbox-photo-title" className="story-title">
                    {d.editInfoBtn}
                  </h2>
                )}
                <button
                  type="button"
                  className="btn btn-quiet btn-sm"
                  onClick={onClose}
                >
                  <X size={18} strokeWidth={1.5} aria-hidden="true" />
                  <span>{d.close}</span>
                </button>
              </div>

              {!editingInfo ? (
                <>
                  <div className="story-meta-line">
                    {dateText && <span>{dateText}</span>}
                    {photo.location && (
                      <>
                        <span aria-hidden="true">•</span>
                        <span>{photo.location}</span>
                      </>
                    )}
                    <span className="tag">{albumLabel}</span>
                  </div>
                  <div>
                    <button
                      type="button"
                      className="btn btn-text btn-sm"
                      style={{ paddingInline: 4 }}
                      onClick={startEditInfo}
                    >
                      <Pencil size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>{lang === 'id' ? `${d.editInfoBtn} judul / lokasi` : `${d.editInfoBtn} title / location`}</span>
                    </button>
                  </div>
                </>
              ) : (
                <form onSubmit={saveEditInfo} className="comment-form">
                  <div className="field">
                    <label htmlFor="edit-photo-title" className="field-label">
                      {d.fieldTitle}
                    </label>
                    <input
                      id="edit-photo-title"
                      type="text"
                      value={draftTitle}
                      onChange={(e) => setDraftTitle(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="edit-photo-location" className="field-label">
                      {d.fieldLocation}
                    </label>
                    <input
                      id="edit-photo-location"
                      type="text"
                      value={draftLocation}
                      onChange={(e) => setDraftLocation(e.target.value)}
                      placeholder={d.locationPlaceholder}
                      className="input"
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="submit" className="btn btn-primary btn-sm">
                      {d.saveBtn}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setEditingInfo(false)}
                    >
                      {d.cancelBtn}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* People Tags */}
            <section className="story-section" aria-label={d.peopleInPhoto}>
              <h3 className="story-section-title">{d.peopleInPhoto}</h3>
              {(photo.people || []).length > 0 ? (
                <div className="tag-list">
                  {photo.people.map((person) => (
                    <span key={person} className="tag-removable">
                      <button
                        type="button"
                        className="tag-link-btn"
                        onClick={() => {
                          onClose();
                          onSelectPerson(person);
                        }}
                      >
                        {person}
                      </button>
                      <button
                        type="button"
                        className="tag-remove-btn"
                        aria-label={`${d.close}: ${person}`}
                        onClick={() => handleRemoveTag(person)}
                      >
                        <X size={13} strokeWidth={1.75} aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="field-hint">{d.noPeopleTagged}</p>
              )}

              <form onSubmit={handleAddTag} className="inline-add-form">
                <label htmlFor="add-person-tag" className="sr-only">
                  {d.addTagPlaceholder}
                </label>
                <input
                  id="add-person-tag"
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  placeholder={d.addTagPlaceholder}
                  className="input"
                />
                <button type="submit" className="btn btn-secondary btn-sm">
                  <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>{d.addTagBtn}</span>
                </button>
              </form>
            </section>

            {/* Story behind the photo */}
            <section className="story-section" aria-label={d.storyHeading}>
              <div className="story-section-head">
                <h3 className="story-section-title">{d.storyHeading}</h3>
                {!editingStory && (
                  <button
                    type="button"
                    className="btn btn-text btn-sm"
                    style={{ minHeight: 36, paddingInline: 8 }}
                    onClick={startEditStory}
                  >
                    {photo.desc ? d.editStoryBtn : d.addStoryBtn}
                  </button>
                )}
              </div>

              {!editingStory ? (
                photo.desc ? (
                  <p className="story-text">{photo.desc}</p>
                ) : (
                  <p className="field-hint">{d.noStoryYet}</p>
                )
              ) : (
                <form onSubmit={saveEditStory} className="comment-form">
                  <label htmlFor="edit-story-text" className="sr-only">
                    {d.storyHeading}
                  </label>
                  <textarea
                    id="edit-story-text"
                    rows={4}
                    value={draftStory}
                    onChange={(e) => setDraftStory(e.target.value)}
                    placeholder={d.storyPlaceholder}
                    className="textarea"
                  />
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="submit" className="btn btn-primary btn-sm">
                      {d.saveBtn}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setEditingStory(false)}
                    >
                      {d.cancelBtn}
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Comments / Family Notes */}
            <section className="story-section" aria-label={d.commentsHeading}>
              <h3 className="story-section-title">
                {d.commentsHeading} ({photo.comments?.length || 0})
              </h3>

              {(photo.comments || []).length > 0 ? (
                <ul className="comment-list">
                  {photo.comments.map((c) => (
                    <li key={c.id} className="comment-item">
                      <div className="comment-head">
                        <span className="comment-author">{c.author}</span>
                        <span className="comment-time">{c.createdAt}</span>
                      </div>
                      <p className="comment-body">{c.text}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="field-hint">{d.noCommentsYet}</p>
              )}

              <form onSubmit={handlePostComment} className="comment-form" noValidate>
                <div className="field">
                  <label htmlFor="comment-author" className="field-label">
                    {d.commentNameLabel}
                  </label>
                  <input
                    id="comment-author"
                    type="text"
                    value={commentAuthor}
                    onChange={(e) => setCommentAuthor(e.target.value)}
                    placeholder={d.commentNamePlaceholder}
                    className="input"
                  />
                </div>
                <div className="field">
                  <label htmlFor="comment-body" className="field-label">
                    {d.commentBodyLabel}
                  </label>
                  <textarea
                    id="comment-body"
                    rows={2}
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder={d.commentBodyPlaceholder}
                    className="textarea"
                  />
                </div>
                {commentErr && (
                  <div role="alert" className="form-error">
                    <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{commentErr}</span>
                  </div>
                )}
                <button type="submit" className="btn btn-secondary btn-sm">
                  {d.commentSubmitBtn}
                </button>
              </form>
            </section>

            {/* Technical metadata & delete local */}
            <section className="story-section">
              {isVideo && <p className="field-hint">{d.videoPlayerNote}</p>}
              {photo.source === 'drive' && photo.driveViewUrl && (
                <div>
                  <a
                    href={photo.driveViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-quiet btn-sm"
                  >
                    <ExternalLink size={15} strokeWidth={1.5} aria-hidden="true" />
                    <span>{d.openInDriveLink}</span>
                  </a>
                </div>
              )}
              <p className="field-hint">{d.localMetaNote}</p>
              {photo.fileName && (
                <p className="field-hint" style={{ overflowWrap: 'anywhere' }}>
                  {d.metaFile}: {photo.fileName}
                </p>
              )}
              {photo.source === 'local' && !confirmingDelete && (
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm btn-full"
                  onClick={() => setConfirmingDelete(true)}
                >
                  <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>{d.deletePhotoBtn}</span>
                </button>
              )}
              {photo.source === 'local' && confirmingDelete && (
                <div className="confirm-box" role="alertdialog" aria-label={d.confirmDeletePrompt}>
                  <p className="confirm-text">{d.confirmDeletePrompt}</p>
                  <div className="confirm-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setConfirmingDelete(false)}
                    >
                      {d.cancelBtn}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => onDelete(photo.id)}
                    >
                      {d.confirmDelete}
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </dialog>
  );
}

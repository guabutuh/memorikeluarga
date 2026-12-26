import { useEffect, useRef, useState } from 'react';
import { X, Upload, AlertCircle } from 'lucide-react';
import { ALBUM_OPTIONS } from '../data/albumUtils';

export default function UploadDialog({ open, d, lang, defaultAlbum, onClose, onSave }) {
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);

  const [title, setTitle] = useState('');
  const [year, setYear] = useState(() => String(new Date().getFullYear()));
  const [exactDate, setExactDate] = useState('');
  const [albumKey, setAlbumKey] = useState(defaultAlbum || 'kumpul');
  const [location, setLocation] = useState('');
  const [peopleText, setPeopleText] = useState('');
  const [desc, setDesc] = useState('');

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      triggerRef.current = document.activeElement;
      setYear(String(new Date().getFullYear()));
      setAlbumKey(defaultAlbum && defaultAlbum !== 'all' ? defaultAlbum : 'kumpul');
      setError('');
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
        triggerRef.current.focus();
      }
      triggerRef.current = null;
    }
  }, [open, defaultAlbum]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const resetForm = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl('');
    setTitle('');
    setExactDate('');
    setLocation('');
    setPeopleText('');
    setDesc('');
    setError('');
    setIsDragging(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    if (saving) return;
    resetForm();
    onClose();
  };

  const acceptFile = (picked) => {
    if (!picked) return;
    if (!picked.type.startsWith('image/')) {
      setError(d.errNotImage);
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(picked);
    setPreviewUrl(URL.createObjectURL(picked));
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) {
      setError(d.errNoFile);
      return;
    }
    if (!title.trim()) {
      setError(d.errNoTitle);
      return;
    }
    const yearNum = Number(year);
    if (!Number.isInteger(yearNum) || yearNum < 1900 || yearNum > 2100) {
      setError(d.errBadYear);
      return;
    }

    setSaving(true);
    setError('');

    const people = peopleText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        await onSave({
          name: title.trim(),
          year: yearNum,
          date: exactDate || String(yearNum),
          albumKey,
          location: location.trim(),
          people,
          desc: desc.trim(),
          fileName: file.name,
          dataUrl: ev.target.result,
        });
        resetForm();
        onClose();
      } finally {
        setSaving(false);
      }
    };
    reader.onerror = () => {
      setSaving(false);
      setError(d.errNotImage);
    };
    reader.readAsDataURL(file);
  };

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="upload-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) handleClose();
      }}
    >
      <div className="dialog-header">
        <div>
          <h2 id="upload-dialog-title" className="dialog-title">
            {d.uploadTitle}
          </h2>
          <p className="dialog-subtitle">{d.uploadSubtitle}</p>
        </div>
        <button
          type="button"
          className="btn btn-quiet btn-icon"
          onClick={handleClose}
          disabled={saving}
          aria-label={d.close}
        >
          <X size={18} strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      <div className="dialog-body">
        <form onSubmit={handleSubmit} className="upload-form" noValidate>
          {/* Real Drag & Drop area */}
          <div
            className={`dropzone${isDragging ? ' dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              acceptFile(e.dataTransfer.files?.[0]);
            }}
          >
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={title || file?.name || ''}
                width="360"
                height="220"
                className="file-preview-img"
              />
            ) : (
              <>
                <Upload size={24} strokeWidth={1.5} style={{ color: 'var(--sage)' }} aria-hidden="true" />
                <div>
                  <p className="dropzone-title">{d.dropzoneHeading}</p>
                  <p className="field-hint">{d.dropzoneSub}</p>
                </div>
              </>
            )}

            <input
              id="upload-file-input"
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="file-input-native"
              onChange={(e) => acceptFile(e.target.files?.[0])}
              disabled={saving}
            />
            <label htmlFor="upload-file-input" className="btn btn-secondary btn-sm">
              <span>{file ? d.changePhotoBtn : d.pickPhotoBtn}</span>
            </label>
          </div>

          {/* Required minimal fields: Year + Short Title */}
          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="upload-year" className="field-label">
                {d.uploadYearLabel}
              </label>
              <input
                id="upload-year"
                type="number"
                inputMode="numeric"
                min="1900"
                max="2100"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="input tabular"
                required
                disabled={saving}
              />
            </div>

            <div className="field">
              <label htmlFor="upload-album" className="field-label">
                {d.uploadAlbumLabel}
              </label>
              <select
                id="upload-album"
                value={albumKey}
                onChange={(e) => setAlbumKey(e.target.value)}
                className="select"
                disabled={saving}
              >
                {ALBUM_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label[lang] || opt.label.id}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="upload-title" className="field-label">
              {d.uploadTitleLabel}
            </label>
            <input
              id="upload-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={d.uploadTitlePlaceholder}
              className="input"
              required
              disabled={saving}
            />
          </div>

          {/* Optional fields */}
          <div className="form-grid-2">
            <div className="field">
              <label htmlFor="upload-location" className="field-label">
                {d.uploadLocationLabel}
              </label>
              <input
                id="upload-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={d.uploadLocationPlaceholder}
                className="input"
                disabled={saving}
              />
            </div>

            <div className="field">
              <label htmlFor="upload-date" className="field-label">
                {d.uploadDateLabel}
              </label>
              <input
                id="upload-date"
                type="date"
                value={exactDate}
                onChange={(e) => {
                  setExactDate(e.target.value);
                  if (e.target.value) setYear(e.target.value.slice(0, 4));
                }}
                className="input"
                disabled={saving}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="upload-people" className="field-label">
              {d.uploadPeopleLabel}
            </label>
            <input
              id="upload-people"
              type="text"
              value={peopleText}
              onChange={(e) => setPeopleText(e.target.value)}
              placeholder={d.uploadPeoplePlaceholder}
              className="input"
              disabled={saving}
            />
          </div>

          <div className="field">
            <label htmlFor="upload-story" className="field-label">
              {d.uploadStoryLabel}
            </label>
            <textarea
              id="upload-story"
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder={d.uploadStoryPlaceholder}
              className="textarea"
              disabled={saving}
            />
          </div>

          <p className="storage-note">{d.uploadNotice}</p>

          {error && (
            <div role="alert" className="form-error">
              <AlertCircle size={18} strokeWidth={1.5} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{error}</span>
            </div>
          )}

          <div className="dialog-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleClose}
              disabled={saving}
            >
              {d.cancelBtn}
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? d.savingBtn : d.uploadSaveBtn}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}

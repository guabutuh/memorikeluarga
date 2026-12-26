import { useState } from 'react';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import { formatMonthYear } from '../data/albumUtils';

export default function LockScreen({
  d,
  lang,
  onUnlock,
  passError,
  albumSummaries,
  totalPhotos,
  loading,
}) {
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onUnlock(passwordInput);
  };

  const firstDates = albumSummaries.map((a) => a.firstDate).filter(Boolean).sort((a, b) => a - b);
  const lastDates = albumSummaries.map((a) => a.lastDate).filter(Boolean).sort((a, b) => b - a);
  const rangeText =
    firstDates[0] && lastDates[0]
      ? `${formatMonthYear(firstDates[0], lang)} - ${formatMonthYear(lastDates[0], lang)}`
      : '';

  return (
    <main id="main-content" className="lock-main">
      <div className="container">
        <div className="lock-layout enter-content">
          <section className="lock-panel" aria-labelledby="lock-heading">
            <div>
              <h1 id="lock-heading" className="lock-title">
                {d.lockTitle}
              </h1>
              <p className="lock-desc">{d.lockDesc}</p>
            </div>

            <form onSubmit={handleSubmit} className="lock-form" noValidate>
              <div className="field">
                <label htmlFor="album-password" className="field-label">
                  {d.passwordLabel}
                </label>
                <div className="password-wrap">
                  <input
                    id="album-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder={d.passwordPlaceholder}
                    aria-invalid={passError ? 'true' : undefined}
                    aria-describedby={passError ? 'password-error' : undefined}
                    className="input"
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    aria-label={showPassword ? d.hidePassword : d.showPassword}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? (
                      <EyeOff size={18} strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <Eye size={18} strokeWidth={1.5} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {passError && (
                <div id="password-error" role="alert" className="form-error">
                  <AlertCircle size={18} strokeWidth={1.5} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{d.wrongPass}</span>
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-full">
                {d.unlockBtn}
              </button>
            </form>
          </section>

          <aside className="folio-card" aria-label={d.archiveSummaryLabel}>
            <div className="folio-top">
              <div>
                <div className="folio-figure tabular">{loading ? '...' : totalPhotos}</div>
                <p className="folio-caption">{d.archiveSummaryLabel}</p>
              </div>
              {rangeText && <span className="tag">{rangeText}</span>}
            </div>

            {!loading && albumSummaries.length > 0 && (
              <ul className="folio-list">
                {albumSummaries.map((album) => (
                  <li key={album.key} className="folio-row">
                    <div>
                      <div className="folio-album-name">{album.label}</div>
                      {album.dateRange && (
                        <div className="folio-album-date">{album.dateRange}</div>
                      )}
                    </div>
                    <span className="folio-album-count tabular">
                      {album.videoCount > 0
                        ? `${album.imageCount} ${d.photoUnit} • ${album.videoCount} ${d.videoUnit}`
                        : `${album.imageCount} ${d.photoUnit}`}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <p className="folio-note">{d.archiveLockNote}</p>
          </aside>
        </div>
      </div>
    </main>
  );
}

import { useState } from 'react';
import { ImageOff, Film, MessageSquare, Play, Download } from 'lucide-react';
import { formatYearOrLocation } from '../data/albumUtils';

export default function PhotoCard({ photo, lang, d, onOpen, onDownloadStart }) {
  const [fallbackLevel, setFallbackLevel] = useState(0); // 0=primary, 1=w400 retry, 2=failed

  const isVideo = photo.mediaType === 'video';
  const metaText = formatYearOrLocation(photo, lang);
  const commentCount = photo.comments?.length || 0;
  const hasNotes = commentCount > 0 || Boolean(photo.desc);

  const imgSrc =
    fallbackLevel === 1 && photo.source === 'drive'
      ? `https://drive.google.com/thumbnail?id=${photo.id}&sz=w400`
      : photo.thumbSrc;

  const handleImgError = () => {
    if (fallbackLevel === 0 && photo.source === 'drive') {
      setFallbackLevel(1);
    } else {
      setFallbackLevel(2);
    }
  };

  return (
    <article className="polaroid-item">
      <div className="polaroid-card">
        <button
          type="button"
          className="polaroid-open-btn"
          onClick={() => onOpen(photo)}
          aria-label={`${isVideo ? `${d.videoBadge}: ` : ''}${photo.displayTitle}, ${metaText}${
            isVideo && photo.durationLabel ? `, ${photo.durationLabel}` : ''
          }`}
        >
          <div className="polaroid-media">
            {fallbackLevel === 2 ? (
              <div className="polaroid-fallback">
                {isVideo ? (
                  <Film size={24} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <ImageOff size={22} strokeWidth={1.5} aria-hidden="true" />
                )}
                <span>{isVideo ? d.videoBadge : d.thumbError}</span>
              </div>
            ) : (
              <img
                src={imgSrc}
                alt={photo.displayTitle}
                width="640"
                height="480"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="polaroid-img"
                onError={handleImgError}
              />
            )}

            {isVideo && (
              <span className="video-badge" aria-hidden="true">
                <Play size={12} fill="currentColor" strokeWidth={0} />
                <span>{photo.durationLabel || d.videoBadge}</span>
              </span>
            )}
          </div>

          <div className="polaroid-title-wrap">
            <span className="polaroid-title">{photo.displayTitle}</span>
            <span className="polaroid-meta">{metaText}</span>
          </div>
        </button>

        <div className="polaroid-action-row">
          <span
            className={`polaroid-comments${hasNotes ? ' has-notes' : ''}`}
            title={`${commentCount} ${d.commentsHeading.toLowerCase()}`}
          >
            <MessageSquare size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>{commentCount}</span>
          </span>

          <a
            href={photo.downloadUrl}
            download={photo.source === 'local' ? photo.fileName || `${photo.rawName || 'omaopa'}.jpg` : undefined}
            rel="noopener noreferrer"
            className="polaroid-download-link"
            aria-label={`${d.downloadShort} ${photo.displayTitle}`}
            onClick={() => onDownloadStart?.()}
          >
            <Download size={15} strokeWidth={1.6} aria-hidden="true" />
            <span>{d.downloadShort}</span>
          </a>
        </div>
      </div>
    </article>
  );
}

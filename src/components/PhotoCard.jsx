import { useState } from 'react';
import { ImageOff, Film, MessageSquare, Play } from 'lucide-react';
import { formatYearOrLocation } from '../data/albumUtils';

export default function PhotoCard({ photo, lang, d, onOpen }) {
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
    <div className="polaroid-item">
      <button
        type="button"
        className="polaroid-card"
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

        <div className="polaroid-caption">
          <span className="polaroid-title">{photo.displayTitle}</span>
          <div className="polaroid-footer">
            <span className="polaroid-meta">{metaText}</span>
            <span
              className={`polaroid-comments${hasNotes ? ' has-notes' : ''}`}
              title={`${commentCount} ${d.commentsHeading.toLowerCase()}`}
            >
              <MessageSquare size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>{commentCount}</span>
            </span>
          </div>
        </div>
      </button>
    </div>
  );
}

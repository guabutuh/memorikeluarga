import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function GuideDialog({ open, d, onClose }) {
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      triggerRef.current = document.activeElement;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      if (triggerRef.current && typeof triggerRef.current.focus === 'function') {
        triggerRef.current.focus();
      }
      triggerRef.current = null;
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="guide-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-header">
        <div>
          <h2 id="guide-dialog-title" className="dialog-title">
            {d.guideTitle}
          </h2>
          <p className="dialog-subtitle">{d.guideSubtitle}</p>
        </div>
        <button
          type="button"
          className="btn btn-quiet btn-sm"
          onClick={onClose}
        >
          <X size={18} strokeWidth={1.5} aria-hidden="true" />
          <span>{d.close}</span>
        </button>
      </div>

      <div className="dialog-body">
        <ol className="guide-list">
          {d.guideItems.map((item, idx) => (
            <li key={item.title} className="guide-item">
              <span className="guide-num">{String(idx + 1).padStart(2, '0')}</span>
              <div>
                <h3 className="guide-item-title">{item.title}</h3>
                <p className="guide-item-desc">{item.desc}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="dialog-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            {d.guideCloseBtn}
          </button>
        </div>
      </div>
    </dialog>
  );
}

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

// Every pop-up in the app. A native <dialog>, so the browser handles focus,
// Escape, and keeping everything behind it out of reach.
export default function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    (dialog.querySelector('[data-autofocus]') ?? dialog).focus();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      tabIndex={-1}
      className="sheet"
      onCancel={(e) => {
        if (e.target !== ref.current) return; // a file picker inside was cancelled
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // Only the dimmed area outside closes it, not a near miss between keys.
        if (e.target !== ref.current) return;
        const box = ref.current.getBoundingClientRect();
        if (e.clientY < box.top || e.clientY > box.bottom || e.clientX < box.left || e.clientX > box.right) onClose();
      }}
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 className="font-display text-3xl leading-tight">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="press -mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
          <X size={22} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function ConfirmSheet({ title, message, confirmLabel, onConfirm, onClose }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="text-soft">{message}</p>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button type="button" onClick={onClose} className="btn btn-quiet">Cancel</button>
        <button type="button" onClick={onConfirm} className="btn btn-danger">{confirmLabel}</button>
      </div>
    </Sheet>
  );
}

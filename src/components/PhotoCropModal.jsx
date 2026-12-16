import { useCallback, useEffect, useRef, useState } from 'react';
import Cropper from 'react-easy-crop';
import { ZoomIn, ZoomOut } from 'lucide-react';

// Circular crop shape to match the Avatar component (always rounded-full)
// everywhere else in the app. react-easy-crop handles drag-to-reposition and
// pinch/wheel-to-zoom internally, no hand-rolled gesture math.
export default function PhotoCropModal({ imageSrc, onCancel, onConfirm }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleCropComplete = useCallback((_area, pixels) => {
    setCroppedAreaPixels(pixels);
  }, []);

  async function handleConfirm() {
    if (!croppedAreaPixels || saving) return;
    setSaving(true);
    await onConfirm(croppedAreaPixels);
  }

  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={ref} aria-label="Adjust photo" onCancel={(e) => { e.preventDefault(); onCancel(); }} className="m-0 h-dvh max-h-none w-full max-w-none bg-ink text-white">
      <div className="flex h-full flex-col">
      <h2 className="px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-center font-display text-2xl">Adjust photo</h2>

      <div className="relative flex-1 overflow-hidden">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          aspect={1}
          cropShape="round"
          showGrid={false}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={handleCropComplete}
        />
      </div>

      <div className="space-y-3 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3 text-white">
          <ZoomOut size={16} className="shrink-0" />
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1 accent-gold"
            aria-label="Zoom"
          />
          <ZoomIn size={16} className="shrink-0" />
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="btn btn-ghost flex-1"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!croppedAreaPixels || saving}
            className="btn btn-stage flex-1"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
      </div>
    </dialog>
  );
}

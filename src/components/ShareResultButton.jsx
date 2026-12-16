import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { useGamePhotos } from '../hooks/useLive.js';
import { generateShareImage } from '../lib/shareImage.js';

const LABEL = { idle: 'Share picture', busy: 'Drawing…', copied: 'Picture copied', saved: 'Picture saved', failed: 'Couldn’t share' };

// A picture of the result for the group chat: the phone's own share sheet
// when there is one, otherwise the clipboard, otherwise a download.
export default function ShareResultButton({ game, className = 'btn btn-ghost !px-3' }) {
  const [status, setStatus] = useState('idle');
  const photos = useGamePhotos(game);

  async function share() {
    setStatus('busy');
    let done = 'idle';
    try {
      const blob = await generateShareImage(game, photos);
      const file = new File([blob], 'five-crowns.png', { type: 'image/png' });
      const touch = window.matchMedia('(pointer: coarse)').matches;
      try {
        if (touch && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
        else {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          done = 'copied';
        }
      } catch (err) {
        if (err?.name !== 'AbortError') {
          const url = URL.createObjectURL(blob);
          Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          done = 'saved';
        }
      }
    } catch {
      done = 'failed';
    }
    setStatus(done);
    if (done !== 'idle') setTimeout(() => setStatus('idle'), 2500);
  }

  return (
    <button type="button" onClick={share} disabled={status === 'busy'} className={className}>
      <Share2 size={18} />
      <span aria-live="polite">{LABEL[status]}</span>
    </button>
  );
}

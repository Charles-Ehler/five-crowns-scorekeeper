import { useState } from 'react';

// The photo, or children when there isn't one or it won't load (an old
// storage link), instead of a broken-image icon.
export default function Photo({ src, className, children }) {
  const [failed, setFailed] = useState(null);
  if (!src || src === failed) return children;
  return <img src={src} alt="" onError={() => setFailed(src)} className={className} />;
}

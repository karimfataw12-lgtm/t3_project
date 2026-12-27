import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

const STORED = /\/storage\/v1\/object\/public\/(signatures|evidence)\/([^?]+)/;
const cache = new Map();

// Turns a saved file link into a temporary one that works with private buckets.
function signedLink(url, bucket, path) {
  const hit = cache.get(url);
  if (hit && hit.expires > Date.now()) return hit.promise;

  const promise = supabase.storage
    .from(bucket)
    .createSignedUrl(decodeURIComponent(path), 3600)
    .then(({ data, error }) => {
      if (error) throw error;
      return data.signedUrl;
    });

  cache.set(url, { promise, expires: Date.now() + 50 * 60 * 1000 });
  promise.catch(() => cache.delete(url));
  return promise;
}

export default function StoredImg({ src, alt, ...props }) {
  const match = src?.match(STORED);
  const [signed, setSigned] = useState({ from: '', to: '' });

  useEffect(() => {
    const found = src?.match(STORED);
    if (!found) return undefined;
    let live = true;
    signedLink(src, found[1], found[2])
      .then((to) => live && setSigned({ from: src, to }))
      .catch((err) => console.error('Could not open stored file', err.message));
    return () => { live = false; };
  }, [src]);

  // other images (app logos, unsaved previews) are shown as they are
  const shown = match ? (signed.from === src ? signed.to : undefined) : src;
  return <img {...props} src={shown} alt={alt} />;
}

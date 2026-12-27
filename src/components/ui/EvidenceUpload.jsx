import { useRef, useState } from 'react';
import './EvidenceUpload.css';
import StoredImg from './StoredImg';

export default function EvidenceUpload({
  urls = [],
  onAddFiles,
  onRemoveUrl,
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  async function handlePick(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    if (inputRef.current) inputRef.current.value = '';

    setUploading(true);
    try {
      await onAddFiles(files);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="evu">
      <div className="evu-list">
        {urls.map((url) => (
          <div className="evu-thumb" key={url}>
            <StoredImg src={url} alt="Evidence" />
            <button
              type="button"
              className="evu-remove no-print"
              onClick={() => onRemoveUrl(url)}
              aria-label="Remove evidence"
            >
              ✕
            </button>
          </div>
        ))}
        {uploading && (
          <div className="evu-thumb evu-thumb-pending">
            <span className="evu-uploading">…</span>
          </div>
        )}
      </div>

      <button
        type="button"
        className="evu-add no-print"
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
      >
        {uploading ? 'Uploading…' : '+ Add photo'}
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="evu-input"
        onChange={handlePick}
      />
    </div>
  );
}
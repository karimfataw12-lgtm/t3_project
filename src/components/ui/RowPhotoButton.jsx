import { useState } from 'react';
import './PhotoAttachments.css';

// compact "add photo" button for a table row; the photos show in the attachments section
export default function RowPhotoButton({ count, onAddFiles }) {
  const [busy, setBusy] = useState(false);

  async function pick(e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    try {
      await onAddFiles(files);
    } finally {
      setBusy(false);
    }
  }

  return (
    <label className="pa-btn no-print">
      {busy ? 'Uploading…' : count ? `Add photo (${count})` : 'Add photo'}
      <input type="file" accept="image/*" multiple hidden disabled={busy} onChange={pick} />
    </label>
  );
}

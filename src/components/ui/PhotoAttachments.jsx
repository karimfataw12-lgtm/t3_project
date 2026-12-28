import { useState } from 'react';
import StoredImg from './StoredImg';
import useToast from './useToast';
import './PhotoAttachments.css';

// groups: [{ title, urls, onAddFiles?, onRemove? }]  (no handlers = read only)
export default function PhotoAttachments({ groups, captions = {}, onCaption }) {
  const toast = useToast();
  const [printPhotos, setPrintPhotos] = useState(true);
  const [busy, setBusy] = useState('');
  const [open, setOpen] = useState('');
  const total = groups.reduce((n, g) => n + g.urls.length, 0);

  // nothing to show and nothing to add: leave the section out altogether
  if (!total && !groups.some((g) => g.onAddFiles)) return null;

  async function pick(group, e) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(group.title);
    try {
      await group.onAddFiles(files);
    } finally {
      setBusy('');
    }
  }

  function remove(group, url) {
    if (!window.confirm('Remove this photo?')) return;
    group.onRemove(url);
    toast.success('Photo removed', 'Save to keep this change.');
  }

  const picker = (group, label, extra) => (
    <label className="pa-btn">
      {label}
      <input type="file" accept="image/*" hidden disabled={Boolean(busy)} onChange={(e) => pick(group, e)} {...extra} />
    </label>
  );

  return (
    <section className={printPhotos && total ? 'pa' : 'pa pa-noprint'}>
      <div className="pa-head">
        <h3>Photo attachments</h3>
        <label className="no-print">
          <input type="checkbox" checked={printPhotos} onChange={(e) => setPrintPhotos(e.target.checked)} />
          Include photos when printing
        </label>
      </div>

      {/* unticked folds the photos away; viewing hides empty groups */}
      {printPhotos && groups.filter((g) => g.urls.length || g.onAddFiles).map((group) => (
        <div className={group.urls.length ? 'pa-group' : 'pa-group pa-noprint'} key={group.title}>
          <h4>{group.title}</h4>
          <div className="pa-grid">
            {group.urls.map((url) => (
              <figure className="pa-item" key={url}>
                <StoredImg src={url} alt={captions[url] || group.title} onClick={() => setOpen(url)} />
                {onCaption && group.onRemove ? (
                  <input className="pa-caption" placeholder="Add a caption" value={captions[url] || ''}
                    onChange={(e) => onCaption(url, e.target.value)} />
                ) : (
                  captions[url] && <figcaption>{captions[url]}</figcaption>
                )}
                {group.onRemove && (
                  <button type="button" className="pa-remove no-print" aria-label="Remove photo" onClick={() => remove(group, url)}>✕</button>
                )}
              </figure>
            ))}
          </div>
          {group.onAddFiles && (
            <div className="pa-buttons no-print">
              {busy === group.title ? <span>Uploading…</span> : (
                <>
                  {picker(group, 'Take photo', { capture: 'environment' })}
                  {picker(group, 'Choose from gallery', { multiple: true })}
                </>
              )}
            </div>
          )}
        </div>
      ))}

      {open && (
        <div className="pa-viewer no-print" role="dialog" aria-label="Photo" onClick={() => setOpen('')}>
          <StoredImg src={open} alt={captions[open] || 'Attachment'} />
          <button type="button" className="pa-btn">Close</button>
        </div>
      )}
    </section>
  );
}
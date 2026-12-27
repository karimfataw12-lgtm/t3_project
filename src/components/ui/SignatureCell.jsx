import { useState } from 'react';
import SignatureModal from './SignatureModal';
import './SignatureCell.css';
import StoredImg from './StoredImg';

export default function SignatureCell({
  typed = '',
  imageBlob = null,
  imageUrl = '',
  onApply,
}) {
  const [open, setOpen] = useState(false);

  const preview = imageBlob ? URL.createObjectURL(imageBlob) : imageUrl;

  function handleApply({ blob, typed: newTyped }) {
    onApply({ blob, typed: newTyped });
    setOpen(false);
  }

  return (
    <div className="sigcell">
      <button type="button" className="sigcell-trigger" onClick={() => setOpen(true)}>
        {preview ? (
          <StoredImg src={preview} alt="Signature" className="sigcell-img" />
        ) : typed ? (
          <span className="sigcell-typed">{typed}</span>
        ) : (
          <span className="sigcell-empty">Tap to sign</span>
        )}
      </button>

      <SignatureModal
        open={open}
        initialImageUrl={imageUrl}
        initialTyped={typed}
        onClose={() => setOpen(false)}
        onApply={handleApply}
      />
    </div>
  );
}
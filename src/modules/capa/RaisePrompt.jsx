import './Capa.css';

// looks like a toast, but stays until you answer
export default function RaisePrompt({ onYes, onNo }) {
  return (
    <div className="capa-prompt no-print" role="alertdialog" aria-label="Raise a CAPA?">
      <strong>Inspection saved</strong>
      <span>Raise a CAPA for a finding now?</span>
      <div>
        <button type="button" className="capa-btn" onClick={onYes}>Raise CAPA</button>
        <button type="button" className="capa-btn capa-btn-light" onClick={onNo}>Not now</button>
      </div>
    </div>
  );
}

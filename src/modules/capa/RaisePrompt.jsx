import './Capa.css';

// looks like a toast, but stays until you answer
export default function RaisePrompt({ onYes, onNo, title = 'Inspection saved', question = 'Raise a CAPA for a finding now?' }) {
  return (
    <div className="capa-prompt no-print" role="alertdialog" aria-label="Raise a CAPA?">
      <strong>{title}</strong>
      <span>{question}</span>
      <div>
        <button type="button" className="capa-btn" onClick={onYes}>Raise CAPA</button>
        <button type="button" className="capa-btn capa-btn-light" onClick={onNo}>Not now</button>
      </div>
    </div>
  );
}

import SignatureCell from '../../components/ui/SignatureCell';
import './SignOffSection.css';

const BLOCKS = [
  { key: 'reported_by', label: 'Reported by' },
  { key: 'safety_review', label: 'Safety review' },
  { key: 'closeout', label: 'Closure verified by' },
];

export default function SignOffSection({ form, update, signatureFiles, setSignatureFiles }) {
  function handleSignature(key, { blob, typed }) {
    update(`${key}_signature`)({ target: { value: typed } });
    if (blob) {
      setSignatureFiles((s) => ({ ...s, [key]: blob }));
    } else {
      setSignatureFiles((s) => {
        const copy = { ...s };
        delete copy[key];
        return copy;
      });
    }
  }

  return (
    <div className="f25-signoff">
      {BLOCKS.map(({ key, label }) => (
        <div className="f25-signoff-col" key={key}>
          <span className="f25-signoff-label">{label}</span>
          <span className="f25-signoff-sub">Signature</span>
          <SignatureCell
            typed={form[`${key}_signature`]}
            imageBlob={signatureFiles[key] || null}
            imageUrl={form[`${key}_signature_url`] || ''}
            onApply={(payload) => handleSignature(key, payload)}
          />
          <span className="f25-signoff-sub">Name / role</span>
          <input
            className="f25-signoff-line"
            value={form[`${key}_name_role`]}
            onChange={update(`${key}_name_role`)}
          />
          <span className="f25-signoff-sub">Date</span>
          <input
            className="f25-signoff-line"
            type="date"
            value={form[`${key}_date`]}
            onChange={update(`${key}_date`)}
          />
        </div>
      ))}
    </div>
  );
}
import SignatureCell from '../../components/ui/SignatureCell';
import './SignOffSection.css';

const BLOCKS = [
  { key: 'inspected_by', label: 'Inspected by' },
  { key: 'supervisor', label: 'Responsible supervisor' },
  { key: 'closeout', label: 'Close-out verified by' },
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
    <div className="f28-signoff">
      {BLOCKS.map(({ key, label }) => (
        <div className="f28-signoff-col" key={key}>
          <span className="f28-signoff-label">{label}</span>
          <span className="f28-signoff-sub">Signature</span>
          <SignatureCell
            typed={form[`${key}_signature`]}
            imageBlob={signatureFiles[key] || null}
            imageUrl={form[`${key}_signature_url`] || ''}
            onApply={(payload) => handleSignature(key, payload)}
          />
          <span className="f28-signoff-sub">Name / role</span>
          <input
            className="f28-signoff-line"
            value={form[`${key}_name_role`]}
            onChange={update(`${key}_name_role`)}
          />
          <span className="f28-signoff-sub">Date</span>
          <input
            className="f28-signoff-line"
            type="date"
            value={form[`${key}_date`]}
            onChange={update(`${key}_date`)}
          />
        </div>
      ))}
    </div>
  );
}
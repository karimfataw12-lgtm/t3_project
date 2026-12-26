import SignatureCell from '../../components/ui/SignatureCell';
import './SignOffSection.css';

export default function SignOffSection({ form, update, signatureFiles, setSignatureFiles }) {
  function handleSignature(key, { blob, typed }) {
    update(key === 'issued_by' ? 'issued_by_signature' : 'supervisor_signature')({
      target: { value: typed },
    });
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
    <div className="ppe-signoff">
      <div className="ppe-signoff-col">
        <span className="ppe-signoff-label">Issued by</span>
        <span className="ppe-signoff-sub">Signature</span>
        <SignatureCell
          typed={form.issued_by_signature}
          imageBlob={signatureFiles.issued_by || null}
          imageUrl={form.issued_by_signature_url || ''}
          onApply={(payload) => handleSignature('issued_by', payload)}
        />
        <span className="ppe-signoff-sub">Name / role</span>
        <input
          className="ppe-signoff-line"
          value={form.issued_by_name_role}
          onChange={update('issued_by_name_role')}
        />
        <span className="ppe-signoff-sub">Date</span>
        <input
          className="ppe-signoff-line"
          type="date"
          value={form.issued_by_date}
          onChange={update('issued_by_date')}
        />
      </div>

      <div className="ppe-signoff-col">
        <span className="ppe-signoff-label">Supervisor / safety check</span>
        <span className="ppe-signoff-sub">Signature</span>
        <SignatureCell
          typed={form.supervisor_signature}
          imageBlob={signatureFiles.supervisor || null}
          imageUrl={form.supervisor_signature_url || ''}
          onApply={(payload) => handleSignature('supervisor', payload)}
        />
        <span className="ppe-signoff-sub">Name / role</span>
        <input
          className="ppe-signoff-line"
          value={form.supervisor_name_role}
          onChange={update('supervisor_name_role')}
        />
        <span className="ppe-signoff-sub">Date</span>
        <input
          className="ppe-signoff-line"
          type="date"
          value={form.supervisor_date}
          onChange={update('supervisor_date')}
        />
      </div>
    </div>
  );
}
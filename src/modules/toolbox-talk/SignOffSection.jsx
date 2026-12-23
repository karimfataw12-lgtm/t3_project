import SignatureCell from '../../components/ui/SignatureCell';
import './SignOffSection.css';

export default function SignOffSection({ form, update, signatureFiles, setSignatureFiles }) {
  function handleSignature(key, { blob, typed }) {
    update(key === 'led_by' ? 'led_by_signature' : 'supervisor_signature')({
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
    <div className="tt-signoff">
      <div className="tt-signoff-col">
        <span className="tt-signoff-label">Talk led by</span>
        <span className="tt-signoff-sub">Signature</span>
        <SignatureCell
          typed={form.led_by_signature}
          imageBlob={signatureFiles.led_by || null}
          imageUrl={form.led_by_signature_url || ''}
          onApply={(payload) => handleSignature('led_by', payload)}
        />
        <span className="tt-signoff-sub">Name / role</span>
        <input
          className="tt-signoff-line"
          value={form.led_by_name_role}
          onChange={update('led_by_name_role')}
        />
        <span className="tt-signoff-sub">Date</span>
        <input
          className="tt-signoff-line"
          type="date"
          value={form.led_by_date}
          onChange={update('led_by_date')}
        />
      </div>

      <div className="tt-signoff-col">
        <span className="tt-signoff-label">Supervisor / safety check</span>
        <span className="tt-signoff-sub">Signature</span>
        <SignatureCell
          typed={form.supervisor_signature}
          imageBlob={signatureFiles.supervisor || null}
          imageUrl={form.supervisor_signature_url || ''}
          onApply={(payload) => handleSignature('supervisor', payload)}
        />
        <span className="tt-signoff-sub">Name / role</span>
        <input
          className="tt-signoff-line"
          value={form.supervisor_name_role}
          onChange={update('supervisor_name_role')}
        />
        <span className="tt-signoff-sub">Date</span>
        <input
          className="tt-signoff-line"
          type="date"
          value={form.supervisor_date}
          onChange={update('supervisor_date')}
        />
      </div>
    </div>
  );
}
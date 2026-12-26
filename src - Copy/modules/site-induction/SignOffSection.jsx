import SignatureCell from '../../components/ui/SignatureCell';
import './SignOffSection.css';

export default function SignOffSection({ form, update, signatureFiles, setSignatureFiles }) {
  function handleSignature(key, { blob, typed }) {
    update(key === 'led_by' ? 'led_by_signature' : 'host_signature')({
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
    <div className="si-signoff">
      <div className="si-signoff-col">
        <span className="si-signoff-label">Induction led by</span>
        <span className="si-signoff-sub">Signature</span>
        <SignatureCell
          typed={form.led_by_signature}
          imageBlob={signatureFiles.led_by || null}
          imageUrl={form.led_by_signature_url || ''}
          onApply={(payload) => handleSignature('led_by', payload)}
        />
        <span className="si-signoff-sub">Name / role</span>
        <input
          className="si-signoff-line"
          value={form.led_by_name_role}
          onChange={update('led_by_name_role')}
        />
        <span className="si-signoff-sub">Date</span>
        <input
          className="si-signoff-line"
          type="date"
          value={form.led_by_date}
          onChange={update('led_by_date')}
        />
      </div>

      <div className="si-signoff-col">
        <span className="si-signoff-label">Host / supervisor</span>
        <span className="si-signoff-sub">Signature</span>
        <SignatureCell
          typed={form.host_signature}
          imageBlob={signatureFiles.host || null}
          imageUrl={form.host_signature_url || ''}
          onApply={(payload) => handleSignature('host', payload)}
        />
        <span className="si-signoff-sub">Name / role</span>
        <input
          className="si-signoff-line"
          value={form.host_name_role}
          onChange={update('host_name_role')}
        />
        <span className="si-signoff-sub">Date</span>
        <input
          className="si-signoff-line"
          type="date"
          value={form.host_date}
          onChange={update('host_date')}
        />
      </div>
    </div>
  );
}
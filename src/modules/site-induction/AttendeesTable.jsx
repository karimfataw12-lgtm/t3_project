import SignatureCell from '../../components/ui/SignatureCell';
import './AttendeesTable.css';
import DateTimeField from '../../components/ui/DateTimeField';

export default function AttendeesTable({
  rows,
  onChange,
  signatureFiles,
  setSignatureFiles,
}) {
  function updateRow(index, field) {
    return (value) => {
      const next = rows.map((r, i) =>
        i === index ? { ...r, [field]: value } : r
      );
      onChange(next);
    };
  }

  function addRow() {
    const nextNo = rows.length ? rows[rows.length - 1].row_no + 1 : 1;
    onChange([
      ...rows,
      {
        row_no: nextNo,
        name_id: '',
        company_role: '',
        plant_induction_ref: '',
        date_expiry: '',
        signature_text: '',
        signature_url: '',
      },
    ]);
  }

  function removeRow(index) {
    const next = rows
      .filter((_, i) => i !== index)
      .map((r, i) => ({ ...r, row_no: i + 1 }));
    onChange(next);
    setSignatureFiles((s) => {
      const shifted = {};
      Object.keys(s).forEach((key) => {
        const m = key.match(/^row_(\d+)$/);
        if (!m) return;
        const idx = Number(m[1]);
        if (idx === index) return;
        const newIdx = idx > index ? idx - 1 : idx;
        shifted[`row_${newIdx}`] = s[key];
      });
      return shifted;
    });
  }

  function handleSignature(index, { blob, typed }) {
    updateRow(index, 'signature_text')(typed);
    if (blob) {
      setSignatureFiles((s) => ({ ...s, [`row_${index}`]: blob }));
    } else {
      setSignatureFiles((s) => {
        const copy = { ...s };
        delete copy[`row_${index}`];
        return copy;
      });
    }
  }

  return (
    <div className="si-attendees-wrap">
      <table className="si-attendees">
        <thead>
          <tr>
            <th className="si-col-no">#</th>
            <th>Name / ID</th>
            <th>Company / role</th>
            <th>Plant induction or pass ref.</th>
            <th>Date / expiry if applicable</th>
            <th>Person&apos;s signature</th>
            <th className="si-col-action no-print"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.row_no}>
              <td className="si-col-no">{row.row_no}</td>
              <td>
                <input
                  className="si-cell-input"
                  value={row.name_id}
                  onChange={(e) => updateRow(index, 'name_id')(e.target.value)}
                />
              </td>
              <td>
                <input
                  className="si-cell-input"
                  value={row.company_role}
                  onChange={(e) => updateRow(index, 'company_role')(e.target.value)}
                />
              </td>
              <td>
                <input
                  className="si-cell-input"
                  value={row.plant_induction_ref}
                  onChange={(e) => updateRow(index, 'plant_induction_ref')(e.target.value)}
                />
              </td>
              <td>
                <DateTimeField kind="date" label="Expiry" className="si-cell-input"
                value={row.date_expiry}
                onChange={updateRow(index, 'date_expiry')} />
              </td>
              <td className="si-col-sig">
                <SignatureCell
                  typed={row.signature_text}
                  imageBlob={signatureFiles[`row_${index}`] || null}
                  imageUrl={row.signature_url || ''}
                  onApply={(payload) => handleSignature(index, payload)}
                />
              </td>
              <td className="si-col-action no-print">
                <button
                  type="button"
                  className="si-row-remove"
                  onClick={() => removeRow(index)}
                  aria-label="Remove attendee"
                >
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="si-attendees-actions no-print">
        <button type="button" className="si-add-attendee" onClick={addRow}>
          + Add attendee
        </button>
      </div>
    </div>
  );
}
import SignatureCell from '../../components/ui/SignatureCell';
import './AttendanceTable.css';

export default function AttendanceTable({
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
        trade_or_company: '',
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
      const copy = { ...s };
      // shift signature blobs after removed index
      const shifted = {};
      Object.keys(copy).forEach((key) => {
        const m = key.match(/^row_(\d+)$/);
        if (!m) return;
        const idx = Number(m[1]);
        if (idx === index) return;
        const newIdx = idx > index ? idx - 1 : idx;
        shifted[`row_${newIdx}`] = copy[key];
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
    <div className="tt-attendance-wrap">
      <table className="tt-attendance">
        <thead>
          <tr>
            <th className="tt-col-no">No.</th>
            <th>Name / ID</th>
            <th>Trade or company</th>
            <th>Signature or mark</th>
            <th className="tt-col-action no-print"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.row_no}>
              <td className="tt-col-no">{row.row_no}</td>
              <td>
                <input
                  className="tt-cell-input"
                  value={row.name_id}
                  onChange={(e) => updateRow(index, 'name_id')(e.target.value)}
                />
              </td>
              <td>
                <input
                  className="tt-cell-input"
                  value={row.trade_or_company}
                  onChange={(e) => updateRow(index, 'trade_or_company')(e.target.value)}
                />
              </td>
              <td className="tt-col-sig">
                <SignatureCell
                  typed={row.signature_text}
                  imageBlob={signatureFiles[`row_${index}`] || null}
                  imageUrl={row.signature_url || ''}
                  onApply={(payload) => handleSignature(index, payload)}
                />
              </td>
              <td className="tt-col-action no-print">
                <button
                  type="button"
                  className="tt-row-remove"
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

      <div className="tt-attendance-actions no-print">
        <button type="button" className="tt-add-attendee" onClick={addRow}>
          + Add attendee
        </button>
      </div>
    </div>
  );
}
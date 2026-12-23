import EvidenceUpload from '../../components/ui/EvidenceUpload';
import { uploadEvidence } from '../../lib/storage';
import './FindingsTable.css';

export default function FindingsTable({ rows, onChange }) {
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
        location_finding: '',
        priority: '',
        immediate_action: '',
        owner_due_date: '',
        evidence_date_verifier: '',
        evidence_urls: [],
      },
    ]);
  }

  function removeRow(index) {
    const next = rows
      .filter((_, i) => i !== index)
      .map((r, i) => ({ ...r, row_no: i + 1 }));
    onChange(next);
  }

  async function addEvidence(index, files) {
    const uploaded = await Promise.all(files.map((f) => uploadEvidence(f)));
    const row = rows[index];
    updateRow(index, 'evidence_urls')([...(row.evidence_urls || []), ...uploaded]);
  }

  function removeEvidence(index, url) {
    const row = rows[index];
    updateRow(index, 'evidence_urls')((row.evidence_urls || []).filter((x) => x !== url));
  }

  return (
    <div className="f28-findings-wrap">
      <table className="f28-findings">
        <thead>
          <tr>
            <th className="f28-col-no">#</th>
            <th className="f28-col-finding">Location / finding</th>
            <th className="f28-col-priority">Priority</th>
            <th className="f28-col-action">Immediate action / correction required</th>
            <th className="f28-col-owner">Owner and due date</th>
            <th className="f28-col-evidence">Evidence, date and verifier</th>
            <th className="f28-col-tableaction no-print"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.row_no}>
              <td className="f28-col-no">{row.row_no}</td>
              <td>
                <textarea
                  className="f28-cell-area"
                  rows={2}
                  value={row.location_finding}
                  onChange={(e) => updateRow(index, 'location_finding')(e.target.value)}
                />
              </td>
              <td>
                <input
                  className="f28-cell-input"
                  value={row.priority}
                  onChange={(e) => updateRow(index, 'priority')(e.target.value)}
                />
              </td>
              <td>
                <textarea
                  className="f28-cell-area"
                  rows={2}
                  value={row.immediate_action}
                  onChange={(e) => updateRow(index, 'immediate_action')(e.target.value)}
                />
              </td>
              <td>
                <textarea
                  className="f28-cell-area"
                  rows={2}
                  value={row.owner_due_date}
                  onChange={(e) => updateRow(index, 'owner_due_date')(e.target.value)}
                />
              </td>
              <td>
                <textarea
                  className="f28-cell-area"
                  rows={2}
                  value={row.evidence_date_verifier}
                  onChange={(e) => updateRow(index, 'evidence_date_verifier')(e.target.value)}
                />
                <EvidenceUpload
                  urls={row.evidence_urls || []}
                  onAddFiles={(files) => addEvidence(index, files)}
                  onRemoveUrl={(url) => removeEvidence(index, url)}
                />
              </td>
              <td className="f28-col-tableaction no-print">
                <button
                  type="button"
                  className="f28-row-remove"
                  onClick={() => removeRow(index)}
                  aria-label="Remove finding"
                >
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="f28-findings-actions no-print">
        <button type="button" className="f28-add-finding" onClick={addRow}>
          + Add finding
        </button>
      </div>
    </div>
  );
}
import RowPhotoButton from '../../components/ui/RowPhotoButton';
import { uploadEvidence } from '../../lib/storage';
import './FindingsTable.css';
import DateTimeField from '../../components/ui/DateTimeField';
import ListSelect from '../../components/ui/ListSelect';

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
    // update the latest rows, so typing during an upload isn't lost
    onChange((current) => current.map((r, i) =>
      i === index ? { ...r, evidence_urls: [...(r.evidence_urls || []), ...uploaded] } : r
    ));
  }

  return (
    <div className="f28-findings-wrap">
      <table className="f28-findings">
        <thead>
          <tr>
            <th className="f28-col-no">#</th>
            <th className="f28-col-finding">Location / finding</th>
            <th className="f28-col-priority">Priority / status</th>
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
                <ListSelect listKey="finding_priority" label="Priority" className="f28-cell-input" value={row.priority}
                  onChange={(v) => updateRow(index, 'priority')(v)} />
                <ListSelect listKey="action_status" label="Finding status" className="f28-cell-input" value={row.status}
                  onChange={(v, counts) => onChange(rows.map((r, i) => (i === index ? { ...r, status: v, status_counts: counts } : r)))} />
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
                <DateTimeField kind="date" label="Owner and due date" withText multiline placeholder="Owner" className="f28-cell-area"
                value={row.owner_due_date}
                onChange={updateRow(index, 'owner_due_date')} />
              </td>
              <td>
                <DateTimeField kind="date" label="Evidence and verifier" withText multiline placeholder="Evidence, verifier" className="f28-cell-area"
                value={row.evidence_date_verifier}
                onChange={updateRow(index, 'evidence_date_verifier')} />
                <RowPhotoButton count={row.evidence_urls?.length} onAddFiles={(files) => addEvidence(index, files)} />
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
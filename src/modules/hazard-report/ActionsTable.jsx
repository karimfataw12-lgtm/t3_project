import './ActionsTable.css';
import DateTimeField from '../../components/ui/DateTimeField';

export default function ActionsTable({ rows, onChange }) {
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
        action_required: '',
        responsible_person: '',
        due_date_time: '',
        evidence_date_checked: '',
      },
    ]);
  }

  function removeRow(index) {
    const next = rows
      .filter((_, i) => i !== index)
      .map((r, i) => ({ ...r, row_no: i + 1 }));
    onChange(next);
  }

  return (
    <div className="f25-actions-wrap">
      <table className="f25-actions">
        <thead>
          <tr>
            <th className="f25-col-no">#</th>
            <th className="f25-col-action">Action required</th>
            <th className="f25-col-person">Responsible person</th>
            <th className="f25-col-due">Due date / time</th>
            <th className="f25-col-evidence">Evidence and date checked</th>
            <th className="f25-col-tableaction no-print"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.row_no}>
              <td className="f25-col-no">{row.row_no}</td>
              <td>
                <textarea
                  className="f25-cell-area"
                  rows={2}
                  value={row.action_required}
                  onChange={(e) => updateRow(index, 'action_required')(e.target.value)}
                />
              </td>
              <td>
                <input
                  className="f25-cell-input"
                  value={row.responsible_person}
                  onChange={(e) => updateRow(index, 'responsible_person')(e.target.value)}
                />
              </td>
              <td>
                <DateTimeField kind="datetime" label="Due" className="f25-cell-input"
                value={row.due_date_time}
                onChange={updateRow(index, 'due_date_time')} />
              </td>
              <td>
                <DateTimeField kind="date" label="Evidence checked" withText multiline placeholder="Evidence" className="f25-cell-input"
                value={row.evidence_date_checked}
                onChange={updateRow(index, 'evidence_date_checked')} />
              </td>
              <td className="f25-col-tableaction no-print">
                <button
                  type="button"
                  className="f25-row-remove"
                  onClick={() => removeRow(index)}
                  aria-label="Remove action"
                >
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="f25-actions-actions no-print">
        <button type="button" className="f25-add-action" onClick={addRow}>
          + Add action
        </button>
      </div>
    </div>
  );
}
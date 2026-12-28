import './NotificationsTable.css';
import DateTimeField from '../../components/ui/DateTimeField';

export default function NotificationsTable({ rows, onChange }) {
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
        person_org_notified: '',
        notified_by: '',
        date_time: '',
        method_reference: '',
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
    <div className="f26-notif-wrap">
      <table className="f26-notif">
        <thead>
          <tr>
            <th className="f26-col-no">#</th>
            <th>Person / organisation notified</th>
            <th>By whom</th>
            <th>Date / time</th>
            <th>Method / reference</th>
            <th className="f26-col-action no-print"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.row_no}>
              <td className="f26-col-no">{row.row_no}</td>
              <td>
                <input
                  className="f26-cell-input"
                  value={row.person_org_notified}
                  onChange={(e) => updateRow(index, 'person_org_notified')(e.target.value)}
                />
              </td>
              <td>
                <input
                  className="f26-cell-input"
                  value={row.notified_by}
                  onChange={(e) => updateRow(index, 'notified_by')(e.target.value)}
                />
              </td>
              <td>
                <DateTimeField kind="datetime" label="Notified" className="f26-cell-input"
                value={row.date_time}
                onChange={updateRow(index, 'date_time')} />
              </td>
              <td>
                <input
                  className="f26-cell-input"
                  value={row.method_reference}
                  onChange={(e) => updateRow(index, 'method_reference')(e.target.value)}
                />
              </td>
              <td className="f26-col-action no-print">
                <button
                  type="button"
                  className="f26-row-remove"
                  onClick={() => removeRow(index)}
                  aria-label="Remove notification"
                >
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="f26-notif-actions no-print">
        <button type="button" className="f26-add-notif" onClick={addRow}>
          + Add notification
        </button>
      </div>
    </div>
  );
}
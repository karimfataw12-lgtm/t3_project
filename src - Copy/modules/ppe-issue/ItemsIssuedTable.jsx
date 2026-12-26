import { useEffect, useRef } from 'react';
import './ItemsIssuedTable.css';

function ItemListEditor({ value, onChange }) {
  const lines = (value || '').split('\n');
  const inputsRef = useRef([]);
  const focusNextRef = useRef(null);

  useEffect(() => {
    if (focusNextRef.current !== null) {
      const idx = focusNextRef.current;
      focusNextRef.current = null;
      const el = inputsRef.current[idx];
      if (el) el.focus();
    }
  }, [value]);

  function setLine(index, text) {
    const next = [...lines];
    next[index] = text;
    onChange(next.join('\n'));
  }

  function addLine(afterIndex) {
    const next = [...lines];
    next.splice(afterIndex + 1, 0, '');
    onChange(next.join('\n'));
    focusNextRef.current = afterIndex + 1;
  }

  function removeLine(index) {
    const next = lines.filter((_, i) => i !== index);
    onChange(next.length ? next.join('\n') : '');
  }

  return (
    <div className="ppe-itemlist">
      {lines.map((line, idx) => (
        <div className="ppe-itemline" key={idx}>
          <input
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            className="ppe-itemline-input"
            value={line}
            onChange={(e) => setLine(idx, e.target.value)}
            placeholder={idx === 0 ? 'e.g. Safety helmet – M' : 'Next PPE item – size'}
          />
          <button
            type="button"
            className="ppe-itemline-add no-print"
            onClick={() => addLine(idx)}
            aria-label="Add item line"
            title="Add item"
          >
            +
          </button>
          {lines.length > 1 && (
            <button
              type="button"
              className="ppe-itemline-remove no-print"
              onClick={() => removeLine(idx)}
              aria-label="Remove item line"
              title="Remove item"
            >
              ✕
            </button>
          )}
        </div>
      ))}
      {/* <button
        type="button"
        className="ppe-itemlist-addall no-print"
        onClick={() => addLine(lines.length - 1)}
      >
        + Add PPE item
      </button> */}
    </div>
  );
}

export default function ItemsIssuedTable({ rows, onChange }) {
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
        worker_name_id: '',
        item_and_size: '',
        qty: '',
        new_or_replacement: '',
        reason_old_item_returned: '',
        worker_initials: '',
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
    <div className="ppe-items-wrap">
      <table className="ppe-items">
        <thead>
          <tr>
            <th className="ppe-col-no">#</th>
            <th className="ppe-col-worker">Worker name / ID</th>
            <th className="ppe-col-item">Item and size</th>
            <th className="ppe-col-qty">Qty</th>
            <th className="ppe-col-new">New or replacement</th>
            <th className="ppe-col-reason">Reason / old item qty returned</th>
            <th className="ppe-col-initials">Worker initials</th>
            <th className="ppe-col-action no-print"></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.row_no}>
              <td className="ppe-col-no">{row.row_no}</td>
              <td>
                <input
                  className="ppe-cell-input"
                  value={row.worker_name_id}
                  onChange={(e) => updateRow(index, 'worker_name_id')(e.target.value)}
                />
              </td>
              <td className="ppe-cell-item">
                <ItemListEditor
                  value={row.item_and_size}
                  onChange={updateRow(index, 'item_and_size')}
                />
              </td>
              <td>
                <input
                  className="ppe-cell-input"
                  value={row.qty}
                  onChange={(e) => updateRow(index, 'qty')(e.target.value)}
                />
              </td>
              <td>
                <input
                  className="ppe-cell-input"
                  value={row.new_or_replacement}
                  onChange={(e) => updateRow(index, 'new_or_replacement')(e.target.value)}
                />
              </td>
              <td>
                <input
                  className="ppe-cell-input"
                  value={row.reason_old_item_returned}
                  onChange={(e) => updateRow(index, 'reason_old_item_returned')(e.target.value)}
                />
              </td>
              <td>
                <input
                  className="ppe-cell-input"
                  value={row.worker_initials}
                  onChange={(e) => updateRow(index, 'worker_initials')(e.target.value)}
                />
              </td>
              <td className="ppe-col-action no-print">
                <button
                  type="button"
                  className="ppe-row-remove"
                  onClick={() => removeRow(index)}
                  aria-label="Remove worker row"
                >
                  ✕
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ppe-items-actions no-print">
        <button type="button" className="ppe-add-item" onClick={addRow}>
          + Add worker / item
        </button>
      </div>
    </div>
  );
}
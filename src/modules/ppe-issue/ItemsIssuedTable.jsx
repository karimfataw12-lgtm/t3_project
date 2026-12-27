import './ItemsIssuedTable.css';

function StockLines({ lines, stock, onChange }) {
  const list = lines.length ? lines : [{ item_id: '', variant_id: '', qty: '' }];
  const set = (i, patch) => onChange(list.map((l, n) => (n === i ? { ...l, ...patch } : l)));

  return (
    <div className="ppe-itemlist">
      {list.map((line, i) => {
        const item = stock.find((s) => String(s.id) === line.item_id);
        const variants = item?.store_item_variants || [];
        const variant = variants.find((v) => String(v.id) === line.variant_id);
        const left = !item ? null : item.has_sizes ? variant?.quantity : item.quantity;

        return (
          <div className="ppe-stockline" key={i}>
            <select className="ppe-stock-item" value={line.item_id}
              onChange={(e) => set(i, { item_id: e.target.value, variant_id: '', qty: line.qty || '1' })}>
              <option value="">Choose PPE…</option>
              {stock.map((s) => <option key={s.id} value={String(s.id)}>{s.description}</option>)}
            </select>
            <div className="ppe-stock-detail">
              {item?.has_sizes && (
                <select value={line.variant_id} onChange={(e) => set(i, { variant_id: e.target.value })}>
                  <option value="">Size…</option>
                  {variants.map((v) => <option key={v.id} value={String(v.id)}>{v.size}</option>)}
                </select>
              )}
              <input type="number" min="1" step="1" aria-label="Quantity" placeholder="Qty"
                value={line.qty} onChange={(e) => set(i, { qty: e.target.value })} />
              {left != null && (
                <span className={Number(line.qty) > Number(left) ? 'ppe-stock-left short no-print' : 'ppe-stock-left no-print'}>
                  {left} in stock
                </span>
              )}
              {list.length > 1 && (
                <button type="button" className="ppe-itemline-remove no-print" title="Remove item"
                  onClick={() => onChange(list.filter((_, n) => n !== i))}>✕</button>
              )}
            </div>
          </div>
        );
      })}
      <button type="button" className="ppe-itemlist-addall no-print"
        onClick={() => onChange([...list, { item_id: '', variant_id: '', qty: '' }])}>
        + Add PPE
      </button>
    </div>
  );
}

export default function ItemsIssuedTable({ rows, stock, onChange }) {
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
                <StockLines
                  lines={row.lines || []}
                  stock={stock}
                  onChange={updateRow(index, 'lines')}
                />
              </td>
              <td>
                <input
                  className="ppe-cell-input"
                  value={(row.lines || []).reduce((n, l) => n + (l.item_id ? Number(l.qty) || 0 : 0), 0) || ''}
                  readOnly
                  title="Total of the items"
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
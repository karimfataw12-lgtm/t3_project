import './StatStrip.css';

// doughnut with a tappable legend. parts: [{ key, label, color, test }]
export default function MiniDonut({ title, parts, rows, active, onSelect }) {
  const values = parts.map((p) => rows.filter(p.test).length);
  const total = values.reduce((a, b) => a + b, 0);
  let used = 0;
  const stops = parts.map((p, i) => {
    const from = used;
    used += total ? (values[i] / total) * 100 : 0;
    return `${p.color} ${from}% ${used}%`;
  });

  return (
    <div className="mini-card">
      <h2>{title}</h2>
      <div className="mini-body">
        <div className="mini-ring" style={{ background: total ? `conic-gradient(${stops.join(', ')})` : '#eef1f4' }}>
          <span>{total}</span>
        </div>
        <ul>
          {parts.map((p, i) => (
            <li key={p.key}>
              <button type="button" className={active === p.key ? 'on' : ''} aria-pressed={active === p.key}
                onClick={() => onSelect(active === p.key ? '' : p.key)}>
                <i style={{ background: p.color }} /><span>{p.label}</span>
                <b>{values[i]}</b>
                <small>{total ? Math.round((values[i] / total) * 100) : 0}%</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

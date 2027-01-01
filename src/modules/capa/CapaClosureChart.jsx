import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { isOverdue } from './sources';

const SEGMENTS = [
  ['closed', 'Closed', '#2e7d32'],
  ['progress', 'In progress', '#1976d2'],
  ['open', 'Open', '#fbc02d'],
  ['overdue', 'Overdue', '#d32f2f'],
];

// each action is counted once; anything unclosed and past its date is overdue
const stage = (a) => (a.status_counts === 'closed' ? 'closed' : isOverdue(a) ? 'overdue'
  : a.status_counts === 'progress' ? 'progress' : 'open');

async function readAll() {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('capa_actions')
      .select('status_counts, due_date').order('id').range(from, from + 999);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

export default function CapaClosureChart() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    readAll().then(setRows).catch((err) => setError(err.message));
  }, []);

  const total = rows?.length || 0;
  const segs = SEGMENTS.map(([key, label, color]) => ({ key, label, color, value: (rows || []).filter((r) => stage(r) === key).length }));
  let used = 0;
  const stops = segs.map((s) => {
    const start = used;
    used += total ? (s.value / total) * 100 : 0;
    return `${s.color} ${start}% ${used}%`;
  });

  return (
    <div className="dash-chart-card">
      <h2 className="dash-chart-title"><Link to="/capa" style={{ color: 'inherit', textDecoration: 'none' }}>CAPA closure rate</Link></h2>
      {error ? <p className="dash-chart-empty">{error}</p> : !rows ? <p className="dash-chart-empty">Loading…</p>
        : !total ? <p className="dash-chart-empty">No actions raised yet.</p> : (
          <div className="dash-chart-body">
            <div className="dash-donut" style={{ background: `conic-gradient(${stops.join(', ')})` }}>
              <div className="dash-donut-hole">
                <span className="dash-donut-total">{Math.round((segs[0].value / total) * 100)}%</span>
                <span className="dash-donut-label">closed</span>
              </div>
            </div>
            <ul className="dash-legend">
              {segs.map((s) => (
                <li key={s.key}>
                  <span className="dash-dot" style={{ background: s.color }} />
                  <span className="dash-legend-label">{s.label}</span>
                  <span className="dash-legend-value">{s.value}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
    </div>
  );
}

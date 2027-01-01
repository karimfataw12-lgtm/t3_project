import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import './IncidentCharts.css';

// the "type" tick boxes on the incident form
const TYPES = [
  ['type_injury_illness', 'Injury / illness', '#d32f2f'],
  ['type_property_damage', 'Property damage', '#ef6c00'],
  ['type_environmental', 'Environmental', '#2e7d32'],
  ['type_other', 'Other', '#5b7488'],
];
const PERIODS = [[3, '3 months'], [6, '6 months'], [12, '12 months'], ['year', 'This year']];

const monthKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

export default function IncidentCharts() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState(6);
  const now = new Date();
  // "This year" runs January to December; the others end with the current month
  const count = period === 'year' ? 12 : period;
  const first = period === 'year' ? new Date(now.getFullYear(), 0, 1) : new Date(now.getFullYear(), now.getMonth() - count + 1, 1);
  const months = Array.from({ length: count }, (_, i) => new Date(first.getFullYear(), first.getMonth() + i, 1));
  // don't draw months that haven't happened yet
  const shown = months.filter((m) => m <= now).length;
  const from = `${monthKey(first)}-01`;
  const title = period === 'year' ? String(now.getFullYear()) : `last ${period} months`;

  useEffect(() => {
    setRows(null);
    setError('');
    let live = true;
    supabase.from('incident_reports').select(['date', ...TYPES.map(([key]) => key)].join(', ')).gte('date', from)
      .then(({ data, error: e }) => {
        if (!live) return;
        if (e) setError(e.message);
        else setRows(data);
      });
    return () => { live = false; };
  }, [from]);

  if (error) return <p>{error}</p>;

  const series = TYPES.map(([key, label, color]) => {
    const values = months.map((m) => (rows || []).filter((r) => r[key] && r.date?.startsWith(monthKey(m))).length);
    return { key, label, color, values, total: values.reduce((a, b) => a + b, 0) };
  });
  const barMax = Math.max(1, ...series.map((s) => s.total));
  const lineMax = Math.max(4, ...series.flatMap((s) => s.values));
  const x = (i) => 32 + i * (330 / (count - 1));
  const y = (v) => 150 - (v / lineMax) * 130;

  return (
    <div className="inc-charts">
      <div className="inc-periods" role="group" aria-label="Chart period">
        {PERIODS.map(([key, name]) => (
          <button type="button" key={key} className={period === key ? 'on' : ''} aria-pressed={period === key}
            onClick={() => setPeriod(key)}>{name}</button>
        ))}
      </div>
      <div className="inc-card">
        <h2>Incidents by type <small>{title}</small></h2>
        {!rows ? <p>Loading…</p> : series.map((s) => (
          <div className="inc-bar" key={s.key}>
            <span>{s.label}</span>
            <div><i style={{ width: `${(s.total / barMax) * 100}%`, background: s.color }} /></div>
            <b>{s.total}</b>
          </div>
        ))}
      </div>

      <div className="inc-card">
        <h2>Monthly trend <small>{title}</small></h2>
        {!rows ? <p>Loading…</p> : (
          <>
            <svg viewBox="0 0 380 175" role="img" aria-label={series.map((s) => `${s.label}: ${s.values.join(', ')}`).join('. ')}>
              {[0, 0.5, 1].map((f) => (
                <g key={f}>
                  <line x1="32" x2="362" y1={y(lineMax * f)} y2={y(lineMax * f)} stroke="#e3e8ec" />
                  <text x="22" y={y(lineMax * f) + 4} textAnchor="end">{Math.round(lineMax * f)}</text>
                </g>
              ))}
              {months.map((m, i) => (
                <text key={i} x={x(i)} y="170" textAnchor="middle">{m.toLocaleDateString('en-GB', { month: 'short' })}</text>
              ))}
              {series.map((s) => (
                <g key={s.key} stroke={s.color} fill={s.color}>
                  <polyline fill="none" strokeWidth="2" points={s.values.slice(0, shown).map((v, i) => `${x(i)},${y(v)}`).join(' ')} />
                  {s.values.slice(0, shown).map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r="3" />)}
                </g>
              ))}
            </svg>
            <ul>{series.map((s) => <li key={s.key}><i style={{ background: s.color }} />{s.label}</li>)}</ul>
          </>
        )}
      </div>
    </div>
  );
}
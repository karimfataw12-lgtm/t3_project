import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import './SafetyTriangle.css';

const LEVELS = [
  ['fatality', 'Fatality'],
  ['lti', 'Lost-time injury'],
  ['mti', 'Medical treatment'],
  ['first_aid', 'First aid'],
  ['near_miss', 'Near miss'],
  ['conditions', 'Unsafe conditions and hazards'],
];
const PERIODS = [['week', 'This week'], ['month', 'This month'], ['all', 'To date']];

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// weeks run Monday to Sunday
function range(period) {
  if (period === 'all') return null;
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  if (period === 'month') return [iso(new Date(y, m, 1)), iso(new Date(y, m + 1, 0))];
  const monday = now.getDate() - ((now.getDay() + 6) % 7);
  return [iso(new Date(y, m, monday)), iso(new Date(y, m, monday + 6))];
}

// reads every matching row, 1,000 at a time
async function readAll(table, columns, dates) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    let query = supabase.from(table).select(columns).order('id').range(from, from + 999);
    if (dates) query = query.gte('date', dates[0]).lte('date', dates[1]);
    const { data, error } = await query;
    if (error) throw error;
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}

export default function SafetyTriangle() {
  const [period, setPeriod] = useState('month');
  const [counts, setCounts] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setCounts(null);
    setError('');
    const dates = range(period);
    Promise.all([
      readAll('incident_reports', 'classification_counts', dates),
      readAll('hazard_reports', 'report_near_miss', dates),
    ]).then(([incidents, hazards]) => {
      if (!live) return;
      const next = Object.fromEntries(LEVELS.map(([key]) => [key, 0]));
      incidents.forEach((r) => { if (r.classification_counts in next) next[r.classification_counts] += 1; });
      // each hazard report counts once, at its highest level
      hazards.forEach((r) => { next[r.report_near_miss ? 'near_miss' : 'conditions'] += 1; });
      setCounts(next);
    }).catch((err) => live && setError(err.message));
    return () => { live = false; };
  }, [period]);

  return (
    <section className="tri">
      <div className="tri-head">
        <h2>Safety triangle</h2>
        <div role="group" aria-label="Period">
          {PERIODS.map(([key, name]) => (
            <button type="button" key={key} className={period === key ? 'on' : ''} aria-pressed={period === key}
              onClick={() => setPeriod(key)}>{name}</button>
          ))}
        </div>
      </div>
      {error ? <p>{error}</p> : (
        <ul>
          {LEVELS.map(([key, name], i) => (
            <li key={key}>
              <div className="tri-shape">
                <div className={`tri-level tri-${i}`}>{counts ? counts[key] : '…'}</div>
              </div>
              <span>{name}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
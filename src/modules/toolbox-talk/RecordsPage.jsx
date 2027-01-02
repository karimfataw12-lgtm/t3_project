import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import useSummary from '../../components/ui/useSummary';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './RecordsPage.css';

const TABS = [
  { label: 'New talk', to: '/toolbox-talk', end: true },
  { label: 'Records', to: '/toolbox-talk/records', end: true },
];

// In-memory cache so returning to the tab shows rows instantly
let cachedRecords = null;

const COLORS = ['#0f2a3d', '#1976d2', '#d4a017', '#2e7d32', '#ef6c00', '#5b7488'];
const areaOf = (r) => (r.work_area || '').trim() || 'Not stated';
const people = (r) => (r.toolbox_talk_attendance || []).filter((a) => a.name_id).length;
const weekStart = () => {
  const d = new Date();
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.toLocaleDateString('en-CA');
};
const thisWeek = (r) => r.date >= weekStart() && r.date <= new Date().toLocaleDateString('en-CA');
const total = (rows) => rows.reduce((n, r) => n + people(r), 0);

// the five busiest work areas, then everything else together
function areaParts(records) {
  const counts = {};
  records.forEach((r) => { counts[areaOf(r)] = (counts[areaOf(r)] || 0) + 1; });
  const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a]).slice(0, 5);
  const parts = top.map((name, i) => ({ key: `a-${name}`, label: name, color: COLORS[i], test: (r) => areaOf(r) === name }));
  if (Object.keys(counts).length > 5) parts.push({ key: 'a-rest', label: 'Other areas', color: COLORS[5], test: (r) => !top.includes(areaOf(r)) });
  return parts;
}

export default function RecordsPage() {
  const [records, setRecords] = useState(cachedRecords || []);
  const [loading, setLoading] = useState(!cachedRecords);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const mountedRef = useRef(true);
  const [target, setTarget] = useState(0);

  useEffect(() => {
    supabase.from('app_settings').select('value').eq('key', 'report_targets').maybeSingle()
      .then(({ data }) => setTarget(data?.value?.toolbox_talks || 0));
  }, []);

  const { summary, shown, filtered } = useSummary(records, [
    { key: 'all', label: 'Total talks', test: () => true },
    { key: 'week', label: target ? 'This week / target' : 'This week', test: thisWeek,
      value: (rows) => (target ? `${rows.filter(thisWeek).length} / ${target}` : rows.filter(thisWeek).length) },
    { key: 'people', label: 'Attendances', test: (r) => people(r) > 0, value: total },
    { key: 'avg', label: 'Average per talk', test: (r) => people(r) > 0,
      value: (rows) => (rows.length ? Math.round(total(rows) / rows.length) : 0) },
  ], [
    { title: 'Work areas', parts: areaParts(records) },
    { title: 'Attendance size', parts: [['large', '16 or more', '#2e7d32', 16, Infinity], ['mid', '6 to 15', '#1976d2', 6, 15], ['small', '1 to 5', '#d4a017', 1, 5], ['none', 'None recorded', '#d32f2f', 0, 0]]
      .map(([key, label, color, min, max]) => ({ key: `n-${key}`, label, color, test: (r) => people(r) >= min && people(r) <= max })) },
  ]);

  useEffect(() => {
    mountedRef.current = true;

    async function load() {
      // If we already have cached rows, don't show the big loader —
      // just refresh quietly in the background.
      if (cachedRecords) setRefreshing(true);
      else setLoading(true);

      const { data, error: loadError } = await supabase
        .from('toolbox_talks')
        .select('id, record_no, date, work_area, activity_topic, created_at, toolbox_talk_attendance(name_id)')
        .order('created_at', { ascending: false });

      if (!mountedRef.current) return;

      if (loadError) {
        setError(loadError.message);
      } else {
        cachedRecords = data || [];
        setRecords(cachedRecords);
        setError('');
      }

      setLoading(false);
      setRefreshing(false);
    }

    load();

    return () => {
      mountedRef.current = false;
    };
  }, []);

  return (
    <div className="records">
      <ModuleTabs tabs={TABS} />

      <div className="records-head">
        <h1 className="records-title">Saved Records (F22)</h1>
        {refreshing && <span className="records-refreshing">Refreshing…</span>}
      </div>

      {!loading && !error && summary}

      {loading ? (
        <div className="records-skeleton" aria-hidden="true">
          <div className="records-skeleton-row records-skeleton-head" />
          <div className="records-skeleton-row" />
          <div className="records-skeleton-row" />
          <div className="records-skeleton-row" />
        </div>
      ) : error ? (
        <p className="records-error">{error}</p>
      ) : shown.length === 0 ? (
        <p className="records-empty">{filtered ? 'No records match this selection.' : 'No records yet.'}</p>
      ) : (
        <table className="records-table">
          <thead>
            <tr>
              <th>Record no.</th>
              <th>Date</th>
              <th>Work area / platform</th>
              <th>Activity / topic</th>
              <th className="records-actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td>{r.record_no ? `T3-F22-${r.record_no}` : '—'}</td>
                <td>{r.date || '—'}</td>
                <td>{r.work_area || '—'}</td>
                <td>{r.activity_topic || '—'}</td>
                <td className="records-actions-col">
                  <Link
                    to={`/toolbox-talk/records/${r.id}`}
                    className="records-action-link"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
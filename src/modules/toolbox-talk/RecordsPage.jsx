import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './RecordsPage.css';

const TABS = [
  { label: 'New talk', to: '/toolbox-talk', end: true },
  { label: 'Records', to: '/toolbox-talk/records', end: true },
];

// In-memory cache so returning to the tab shows rows instantly
let cachedRecords = null;

export default function RecordsPage() {
  const [records, setRecords] = useState(cachedRecords || []);
  const [loading, setLoading] = useState(!cachedRecords);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    async function load() {
      // If we already have cached rows, don't show the big loader —
      // just refresh quietly in the background.
      if (cachedRecords) setRefreshing(true);
      else setLoading(true);

      const { data, error: loadError } = await supabase
        .from('toolbox_talks')
        .select('id, record_no, date, work_area, activity_topic, created_at')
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

      {loading ? (
        <div className="records-skeleton" aria-hidden="true">
          <div className="records-skeleton-row records-skeleton-head" />
          <div className="records-skeleton-row" />
          <div className="records-skeleton-row" />
          <div className="records-skeleton-row" />
        </div>
      ) : error ? (
        <p className="records-error">{error}</p>
      ) : records.length === 0 ? (
        <p className="records-empty">No records yet.</p>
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
            {records.map((r) => (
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
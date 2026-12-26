import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './PpeIssueRecordsPage.css';

const TABS = [
  { label: 'New issue', to: '/ppe-issue', end: true },
  { label: 'Records', to: '/ppe-issue/records', end: true },
];

let cachedRecords = null;

export default function PpeIssueRecordsPage() {
  const [records, setRecords] = useState(cachedRecords || []);
  const [loading, setLoading] = useState(!cachedRecords);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;

    async function load() {
      if (cachedRecords) setRefreshing(true);
      else setLoading(true);

      const { data, error: loadError } = await supabase
        .from('ppe_issues')
        .select('id, record_no, date, work_area, crew_subcontractor, created_at')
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
    <div className="ppe-records">
      <ModuleTabs tabs={TABS} />

      <div className="ppe-records-head">
        <h1 className="ppe-records-title">Saved Records (F24)</h1>
        {refreshing && <span className="ppe-records-refreshing">Refreshing…</span>}
      </div>

      {loading ? (
        <div className="ppe-records-skeleton" aria-hidden="true">
          <div className="ppe-records-skeleton-row ppe-records-skeleton-head" />
          <div className="ppe-records-skeleton-row" />
          <div className="ppe-records-skeleton-row" />
          <div className="ppe-records-skeleton-row" />
        </div>
      ) : error ? (
        <p className="ppe-records-error">{error}</p>
      ) : records.length === 0 ? (
        <p className="ppe-records-empty">No records yet.</p>
      ) : (
        <table className="ppe-records-table">
          <thead>
            <tr>
              <th>Record no.</th>
              <th>Date</th>
              <th>Work area / platform</th>
              <th>Crew / subcontractor</th>
              <th className="ppe-records-actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td>{r.record_no ? `T3-F24-${r.record_no}` : '—'}</td>
                <td>{r.date || '—'}</td>
                <td>{r.work_area || '—'}</td>
                <td>{r.crew_subcontractor || '—'}</td>
                <td className="ppe-records-actions-col">
                  <Link
                    to={`/ppe-issue/records/${r.id}`}
                    className="ppe-records-action-link"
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
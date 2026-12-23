import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './SiteInductionRecordsPage.css';

const TABS = [
  { label: 'New induction', to: '/site-induction', end: true },
  { label: 'Records', to: '/site-induction/records', end: true },
];

let cachedRecords = null;

export default function SiteInductionRecordsPage() {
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
        .from('site_inductions')
        .select('id, record_no, date, work_area, host_supervisor, created_at')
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
    <div className="si-records">
      <ModuleTabs tabs={TABS} />

      <div className="si-records-head">
        <h1 className="si-records-title">Saved Records (F23)</h1>
        {refreshing && <span className="si-records-refreshing">Refreshing…</span>}
      </div>

      {loading ? (
        <div className="si-records-skeleton" aria-hidden="true">
          <div className="si-records-skeleton-row si-records-skeleton-head" />
          <div className="si-records-skeleton-row" />
          <div className="si-records-skeleton-row" />
          <div className="si-records-skeleton-row" />
        </div>
      ) : error ? (
        <p className="si-records-error">{error}</p>
      ) : records.length === 0 ? (
        <p className="si-records-empty">No records yet.</p>
      ) : (
        <table className="si-records-table">
          <thead>
            <tr>
              <th>Record no.</th>
              <th>Date</th>
              <th>Work area / platform</th>
              <th>Host / supervisor</th>
              <th className="si-records-actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td>{r.record_no ? `T3-F23-${r.record_no}` : '—'}</td>
                <td>{r.date || '—'}</td>
                <td>{r.work_area || '—'}</td>
                <td>{r.host_supervisor || '—'}</td>
                <td className="si-records-actions-col">
                  <Link
                    to={`/site-induction/records/${r.id}`}
                    className="si-records-action-link"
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
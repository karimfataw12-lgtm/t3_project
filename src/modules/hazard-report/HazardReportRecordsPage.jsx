import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './HazardReportRecordsPage.css';

const TABS = [
  { label: 'New report', to: '/hazard-report', end: true },
  { label: 'Records', to: '/hazard-report/records', end: true },
];

const STATUS_LABELS = {
  open: 'Open',
  escalated: 'Escalated',
  awaiting: 'Awaiting verification',
  closed: 'Closed',
};

let cachedRecords = null;

export default function HazardReportRecordsPage() {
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
        .from('hazard_reports')
        .select('id, record_no, date, work_area, exact_location_activity, status, created_at')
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
    <div className="f25-records">
      <ModuleTabs tabs={TABS} />

      <div className="f25-records-head">
        <h1 className="f25-records-title">Saved Records (F25)</h1>
        {refreshing && <span className="f25-records-refreshing">Refreshing…</span>}
      </div>

      {loading ? (
        <div className="f25-records-skeleton" aria-hidden="true">
          <div className="f25-records-skeleton-row f25-records-skeleton-head" />
          <div className="f25-records-skeleton-row" />
          <div className="f25-records-skeleton-row" />
          <div className="f25-records-skeleton-row" />
        </div>
      ) : error ? (
        <p className="f25-records-error">{error}</p>
      ) : records.length === 0 ? (
        <p className="f25-records-empty">No records yet.</p>
      ) : (
        <table className="f25-records-table">
          <thead>
            <tr>
              <th>Record no.</th>
              <th>Date</th>
              <th>Work area / platform</th>
              <th>Exact location / activity</th>
              <th>Status</th>
              <th className="f25-records-actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td>{r.record_no ? `T3-F25-${r.record_no}` : '—'}</td>
                <td>{r.date || '—'}</td>
                <td>{r.work_area || '—'}</td>
                <td>{r.exact_location_activity || '—'}</td>
                <td>
                  <span className={`f25-status f25-status-${r.status}`}>
                    {STATUS_LABELS[r.status] || r.status}
                  </span>
                </td>
                <td className="f25-records-actions-col">
                  <Link
                    to={`/hazard-report/records/${r.id}`}
                    className="f25-records-action-link"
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
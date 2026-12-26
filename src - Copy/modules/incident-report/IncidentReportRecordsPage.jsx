import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './IncidentReportRecordsPage.css';

const TABS = [
  { label: 'New report', to: '/incident-report', end: true },
  { label: 'Records', to: '/incident-report/records', end: true },
];

let cachedRecords = null;

export default function IncidentReportRecordsPage() {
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
        .from('incident_reports')
        .select('id, record_no, date, work_area, incident_datetime, exact_location_activity, created_at')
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
    <div className="f26-records">
      <ModuleTabs tabs={TABS} />

      <div className="f26-records-head">
        <h1 className="f26-records-title">Saved Records (F26)</h1>
        {refreshing && <span className="f26-records-refreshing">Refreshing…</span>}
      </div>

      {loading ? (
        <div className="f26-records-skeleton" aria-hidden="true">
          <div className="f26-records-skeleton-row f26-records-skeleton-head" />
          <div className="f26-records-skeleton-row" />
          <div className="f26-records-skeleton-row" />
          <div className="f26-records-skeleton-row" />
        </div>
      ) : error ? (
        <p className="f26-records-error">{error}</p>
      ) : records.length === 0 ? (
        <p className="f26-records-empty">No records yet.</p>
      ) : (
        <table className="f26-records-table">
          <thead>
            <tr>
              <th>Record no.</th>
              <th>Date</th>
              <th>Work area / platform</th>
              <th>Incident date and time</th>
              <th>Exact location / activity</th>
              <th className="f26-records-actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td>{r.record_no ? `T3-F26-${r.record_no}` : '—'}</td>
                <td>{r.date || '—'}</td>
                <td>{r.work_area || '—'}</td>
                <td>{r.incident_datetime || '—'}</td>
                <td>{r.exact_location_activity || '—'}</td>
                <td className="f26-records-actions-col">
                  <Link
                    to={`/incident-report/records/${r.id}`}
                    className="f26-records-action-link"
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
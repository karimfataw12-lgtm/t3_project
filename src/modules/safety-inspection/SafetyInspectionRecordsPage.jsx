import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './SafetyInspectionRecordsPage.css';

const TABS = [
  { label: 'New inspection', to: '/safety-inspection', end: true },
  { label: 'Records', to: '/safety-inspection/records', end: true },
];

let cachedRecords = null;

// an inspection's status follows its findings
function overall(findings = []) {
  if (!findings.length) return 'No findings';
  const closed = findings.filter((x) => x.status_counts === 'closed').length;
  if (closed === findings.length) return 'Closed';
  const started = closed || findings.some((x) => x.status_counts === 'progress');
  return `${started ? 'In progress' : 'Open'} (${closed} of ${findings.length} closed)`;
}

export default function SafetyInspectionRecordsPage() {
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
        .from('safety_inspections')
        .select('id, record_no, date, work_area, inspection_type_time, created_at, safety_inspection_findings(status_counts)')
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
    <div className="f28-records">
      <ModuleTabs tabs={TABS} />

      <div className="f28-records-head">
        <h1 className="f28-records-title">Saved Records (F28)</h1>
        {refreshing && <span className="f28-records-refreshing">Refreshing…</span>}
      </div>

      {loading ? (
        <div className="f28-records-skeleton" aria-hidden="true">
          <div className="f28-records-skeleton-row f28-records-skeleton-head" />
          <div className="f28-records-skeleton-row" />
          <div className="f28-records-skeleton-row" />
          <div className="f28-records-skeleton-row" />
        </div>
      ) : error ? (
        <p className="f28-records-error">{error}</p>
      ) : records.length === 0 ? (
        <p className="f28-records-empty">No records yet.</p>
      ) : (
        <table className="f28-records-table">
          <thead>
            <tr>
              <th>Record no.</th>
              <th>Date</th>
              <th>Work area / platform</th>
              <th>Inspection type / time</th>
              <th>Status</th>
              <th className="f28-records-actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td>{r.record_no ? `T3-F28-${r.record_no}` : '—'}</td>
                <td>{r.date || '—'}</td>
                <td>{r.work_area || '—'}</td>
                <td>{r.inspection_type_time || '—'}</td>
                <td>{overall(r.safety_inspection_findings)}</td>
                <td className="f28-records-actions-col">
                  <Link
                    to={`/safety-inspection/records/${r.id}`}
                    className="f28-records-action-link"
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
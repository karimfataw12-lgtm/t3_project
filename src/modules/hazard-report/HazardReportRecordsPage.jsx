import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './HazardReportRecordsPage.css';
import useHazardStatuses from '../../lib/useHazardStatuses';
import StatStrip from '../../components/ui/StatStrip';
import MiniDonut from '../../components/ui/MiniDonut';

const TABS = [
  { label: 'New report', to: '/hazard-report', end: true },
  { label: 'Records', to: '/hazard-report/records', end: true },
];

let cachedRecords = null;

const thisMonth = (r) => r.date?.startsWith(new Date().toLocaleDateString('en-CA').slice(0, 7));
const CARDS = [
  { key: 'all', label: 'Total reports', test: () => true },
  { key: 'near', label: 'Near misses', test: (r) => r.report_near_miss },
  { key: 'open', label: 'Open', test: (r) => r.status !== 'closed' },
  { key: 'closed', label: 'Closed', test: (r) => r.status === 'closed' },
];
// the report types ticked on the form
const TYPES = [
  { key: 't-hazard', label: 'Hazard', color: '#d32f2f', test: (r) => r.report_hazard },
  { key: 't-near', label: 'Near miss', color: '#1976d2', test: (r) => r.report_near_miss },
  { key: 't-unsafe', label: 'Unsafe condition', color: '#ef6c00', test: (r) => r.report_unsafe_condition },
  { key: 't-other', label: 'Other', color: '#5b7488', test: (r) => r.report_other },
];
const STAGE_COLORS = { open: '#fbc02d', escalated: '#d32f2f', awaiting: '#1976d2', closed: '#2e7d32' };

export default function HazardReportRecordsPage() {
  const { labels: STATUS_LABELS } = useHazardStatuses();
  const [records, setRecords] = useState(cachedRecords || []);
  const [loading, setLoading] = useState(!cachedRecords);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const mountedRef = useRef(true);
  const [filter, setFilter] = useState('');
  const [period, setPeriod] = useState('all');
  const scoped = period === 'month' ? records.filter(thisMonth) : records;
  const stages = Object.entries(STAGE_COLORS).map(([key, color]) => ({
    key: `s-${key}`, label: STATUS_LABELS[key] || key, color, test: (r) => r.status === key,
  }));
  const picked = [...CARDS, ...TYPES, ...stages].find((c) => c.key === filter);
  const shown = picked ? scoped.filter(picked.test) : scoped;

  useEffect(() => {
    mountedRef.current = true;

    async function load() {
      if (cachedRecords) setRefreshing(true);
      else setLoading(true);

      const { data, error: loadError } = await supabase
        .from('hazard_reports')
        .select('id, record_no, date, work_area, exact_location_activity, status, report_near_miss, report_hazard, report_unsafe_condition, report_other, created_at')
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

      {!loading && !error && (
        <>
          <div className="mini-periods" role="group" aria-label="Period">
            {[['month', 'This month'], ['all', 'All time']].map(([key, name]) => (
              <button type="button" key={key} className={period === key ? 'on' : ''} aria-pressed={period === key}
                onClick={() => setPeriod(key)}>{name}</button>
            ))}
          </div>
          <StatStrip cards={CARDS} rows={scoped} active={filter} onSelect={setFilter} />
          <div className="mini-grid">
            <MiniDonut title="Report types" parts={TYPES} rows={scoped} active={filter} onSelect={setFilter} />
            <MiniDonut title="Status" parts={stages} rows={scoped} active={filter} onSelect={setFilter} />
          </div>
        </>
      )}

      {loading ? (
        <div className="f25-records-skeleton" aria-hidden="true">
          <div className="f25-records-skeleton-row f25-records-skeleton-head" />
          <div className="f25-records-skeleton-row" />
          <div className="f25-records-skeleton-row" />
          <div className="f25-records-skeleton-row" />
        </div>
      ) : error ? (
        <p className="f25-records-error">{error}</p>
      ) : shown.length === 0 ? (
        <p className="f25-records-empty">{filter || period === 'month' ? 'No records match this selection.' : 'No records yet.'}</p>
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
            {shown.map((r) => (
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
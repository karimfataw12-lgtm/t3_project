import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import useSummary from '../../components/ui/useSummary';
import ModuleTabs from '../../components/ui/ModuleTabs';
import './IncidentReportRecordsPage.css';

const TABS = [
  { label: 'New report', to: '/incident-report', end: true },
  { label: 'Records', to: '/incident-report/records', end: true },
];

let cachedRecords = null;

// matched on what the classification counts as, so renaming it changes nothing
const CLASSES = [
  ['fatality', 'Fatality', '#7f0000'], ['lti', 'LTI', '#d32f2f'], ['mti', 'MTI', '#ef6c00'],
  ['first_aid', 'First aid', '#fbc02d'], ['near_miss', 'Near miss', '#1976d2'], ['conditions', 'Unsafe acts and conditions', '#2e7d32'],
].map(([value, label, color]) => ({ key: `c-${value}`, label, color, test: (r) => r.classification_counts === value }));
const unclassified = (r) => !CLASSES.some((c) => c.test(r));
const CARDS = [
  { key: 'all', label: 'Total reports', test: () => true },
  { key: 'lti', label: 'Lost-time injuries', test: (r) => r.classification_counts === 'lti' },
  { key: 'mti', label: 'Medical treatment', test: (r) => r.classification_counts === 'mti' },
  { key: 'none', label: 'Not classified', test: unclassified },
];
const DONUTS = [
  { title: 'Incident types', parts: [
    { key: 't-injury', label: 'Injury / illness', color: '#d32f2f', test: (r) => r.type_injury_illness },
    { key: 't-property', label: 'Property damage', color: '#ef6c00', test: (r) => r.type_property_damage },
    { key: 't-env', label: 'Environmental', color: '#2e7d32', test: (r) => r.type_environmental },
    { key: 't-other', label: 'Other', color: '#5b7488', test: (r) => r.type_other },
  ] },
  { title: 'Classification', parts: CLASSES },
];

export default function IncidentReportRecordsPage() {
  const [records, setRecords] = useState(cachedRecords || []);
  const [loading, setLoading] = useState(!cachedRecords);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const mountedRef = useRef(true);
  const { summary, shown, filtered } = useSummary(records, CARDS, DONUTS);

  useEffect(() => {
    mountedRef.current = true;

    async function load() {
      if (cachedRecords) setRefreshing(true);
      else setLoading(true);

      const { data, error: loadError } = await supabase
        .from('incident_reports')
        .select('id, record_no, date, work_area, incident_datetime, exact_location_activity, created_at, classification_counts, type_injury_illness, type_property_damage, type_environmental, type_other')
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

      {!loading && !error && summary}

      {loading ? (
        <div className="f26-records-skeleton" aria-hidden="true">
          <div className="f26-records-skeleton-row f26-records-skeleton-head" />
          <div className="f26-records-skeleton-row" />
          <div className="f26-records-skeleton-row" />
          <div className="f26-records-skeleton-row" />
        </div>
      ) : error ? (
        <p className="f26-records-error">{error}</p>
      ) : shown.length === 0 ? (
        <p className="f26-records-empty">{filtered ? 'No records match this selection.' : 'No records yet.'}</p>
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
            {shown.map((r) => (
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
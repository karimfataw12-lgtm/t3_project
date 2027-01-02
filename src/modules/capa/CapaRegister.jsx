import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import useSummary from '../../components/ui/useSummary';
import ModuleTabs from '../../components/ui/ModuleTabs';
import { SOURCES, isOverdue } from './sources';
import { TABS } from './tabs';
import './Capa.css';
import useToast from '../../components/ui/useToast';
import ConfirmModal from '../../components/ui/ConfirmModal';
import deleteCapa from './deleteCapa';

const stage = (r) => (r.status_counts === 'closed' ? 'closed' : isOverdue(r) ? 'overdue'
  : r.status_counts === 'progress' ? 'progress' : 'open');
const CARDS = [
  { key: 'all', label: 'Total actions', test: () => true },
  { key: 'unclosed', label: 'Open', test: (r) => r.status_counts !== 'closed' },
  { key: 'overdue', label: 'Overdue', test: isOverdue },
  { key: 'rate', label: 'Closure rate', test: (r) => r.status_counts === 'closed',
    value: (rows) => (rows.length ? `${Math.round((rows.filter((r) => r.status_counts === 'closed').length / rows.length) * 100)}%` : '–') },
];
const DONUTS = [
  { title: 'Source', parts: Object.entries(SOURCES).map(([key, s], i) => (
    { key: `src-${key}`, label: s.name, color: ['#d32f2f', '#ef6c00', '#1976d2', '#5b7488'][i], test: (r) => r.source_type === key })) },
  { title: 'Status', parts: [['closed', 'Closed', '#2e7d32'], ['progress', 'In progress', '#1976d2'], ['open', 'Open', '#fbc02d'], ['overdue', 'Overdue', '#d32f2f']]
    .map(([key, label, color]) => ({ key: `st-${key}`, label, color, test: (r) => stage(r) === key })) },
];

export default function CapaRegister() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [params] = useSearchParams();

  useEffect(() => {
    supabase.from('capa_actions').select('*').order('created_at', { ascending: false })
      .then(({ data, error: e }) => (e ? setError(e.message) : setRows(data)));
  }, []);

  const toast = useToast();
  const [doomed, setDoomed] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function remove() {
    setDeleting(true);
    try {
      await deleteCapa(doomed.id);
      setRows((list) => list.filter((r) => r.id !== doomed.id));
      toast.success('Action deleted', `CAPA-${doomed.record_no}`);
    } catch (err) {
      toast.error('Delete failed', err.message);
    }
    setDeleting(false);
    setDoomed(null);
  }

  // the period switch works on the date each action was raised
  const records = (rows || []).map((r) => ({ ...r, date: new Date(r.created_at).toLocaleDateString('en-CA') }));
  const { summary, shown } = useSummary(records, CARDS, DONUTS, params.get('status') === 'overdue' ? 'overdue' : '');

  return (
    <div className="capa">
      <ModuleTabs tabs={TABS} />
      <h1>CAPA register</h1>
      {rows && summary}
      {error ? <p>{error}</p> : !rows ? <p>Loading…</p> : !shown.length ? <p>No actions to show.</p> : (
        <div className="capa-scroll">
          <table>
            <thead><tr>{['CAPA no.', 'Source / ref', 'Issue', 'Action required', 'Owner', 'Due date', 'Status', 'Actions'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{shown.map((r) => (
              <tr key={r.id}>
                <td>CAPA-{r.record_no}</td>
                <td>{r.source_ref || SOURCES[r.source_type]?.name}</td>
                <td>{r.issue}</td>
                <td>{r.action || '—'}</td>
                <td>{r.owner || '—'}</td>
                <td className={isOverdue(r) ? 'late' : ''}>{r.due_date || '—'}{isOverdue(r) ? ' (overdue)' : ''}</td>
                <td>{r.status || 'Open'}</td>
                <td>
                  <Link to={`/capa/${r.id}`}>Open</Link>{' '}
                  <button type="button" className="capa-delete" onClick={() => setDoomed(r)}>Delete</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <ConfirmModal open={Boolean(doomed)} title="Delete this action?" message="Its evidence photos are removed too. This cannot be undone."
        confirmLabel="Delete" loading={deleting} onConfirm={remove} onCancel={() => setDoomed(null)} />
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import ModuleTabs from '../../components/ui/ModuleTabs';
import { SOURCES, isOverdue } from './sources';
import { TABS } from './tabs';
import './Capa.css';
import useToast from '../../components/ui/useToast';
import ConfirmModal from '../../components/ui/ConfirmModal';
import deleteCapa from './deleteCapa';

export default function CapaRegister() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');
  const [params] = useSearchParams();
  const [status, setStatus] = useState(params.get('status') || 'all');
  const [source, setSource] = useState('');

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

  const shown = (rows || []).filter((r) => (!source || r.source_type === source)
    && (status === 'all' || (status === 'overdue' ? isOverdue(r) : status === 'closed'
      ? r.status_counts === 'closed' : r.status_counts !== 'closed')));

  return (
    <div className="capa">
      <ModuleTabs tabs={TABS} />
      <h1>CAPA register</h1>
      <div className="capa-filters">
        <select aria-label="Status filter" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All</option><option value="unclosed">Open and in progress</option><option value="overdue">Overdue</option>
          <option value="closed">Closed</option>
        </select>
        <select aria-label="Source filter" value={source} onChange={(e) => setSource(e.target.value)}>
          <option value="">All sources</option>
          {Object.entries(SOURCES).map(([key, s]) => <option key={key} value={key}>{s.name}</option>)}
        </select>
      </div>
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

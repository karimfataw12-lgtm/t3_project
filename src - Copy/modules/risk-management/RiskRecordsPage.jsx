import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import useToast from '../../components/ui/useToast';
import ModuleTabs from '../../components/ui/ModuleTabs';
import { TABS } from './tabs';

export default function RiskRecordsPage() {
  const toast = useToast();
  const [records, setRecords] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.from('risk_assessments').select('id, assessment_no, title, updated_at')
      .order('updated_at', { ascending: false })
      .then(({ data, error: e }) => (e ? setError(e.message) : setRecords(data)));
  }, []);

  async function remove(id) {
    if (!window.confirm('Delete this assessment?')) return;
    const { error: e } = await supabase.from('risk_assessments').delete().eq('id', id);
    if (e) return toast.error('Delete failed', e.message);
    setRecords((list) => list.filter((r) => r.id !== id));
  }

  return (
    <div>
      <ModuleTabs tabs={TABS} />
      <h1>Risk assessment register</h1>
      {error ? <p>{error}</p> : !records ? <p>Loading…</p> : !records.length ? <p>No records yet.</p> : (
        <table>
          <thead><tr><th>Assessment no.</th><th>Title</th><th>Last saved</th><th>Actions</th></tr></thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td>{r.assessment_no}</td>
                <td>{r.title}</td>
                <td>{new Date(r.updated_at).toLocaleString('en-GB')}</td>
                <td>
                  <Link to={`/risk-management/records/${r.id}`}>Open</Link>{' '}
                  <button type="button" onClick={() => remove(r.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

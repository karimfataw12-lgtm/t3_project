import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import useToast from '../../components/ui/useToast';
import ModuleTabs from '../../components/ui/ModuleTabs';
import '../toolbox-talk/RecordsPage.css';
import '../risk-management/RiskRecordsPage.css';

const TABS = [{ label: 'Templates', to: '/settings', end: true }];

export default function TemplatesPage() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.from('risk_templates').select('id, name, created_at').order('name')
      .then(({ data, error: e }) => (e ? setError(e.message) : setList(data)));
  }, []);

  async function rename(item) {
    const name = window.prompt('New name', item.name)?.trim();
    if (!name || name === item.name) return;
    const { error: e } = await supabase.from('risk_templates').update({ name }).eq('id', item.id);
    if (e) return toast.error('Rename failed', e.message);
    setList((l) => l.map((x) => (x.id === item.id ? { ...x, name } : x)));
    toast.success('Template renamed', name);
  }

  async function remove(item) {
    if (!window.confirm(`Delete the template "${item.name}"? Saved assessments are not affected.`)) return;
    const { error: e } = await supabase.from('risk_templates').delete().eq('id', item.id);
    if (e) return toast.error('Delete failed', e.message);
    setList((l) => l.filter((x) => x.id !== item.id));
    toast.success('Template deleted', item.name);
  }

  return (
    <div className="records rm-records">
      <ModuleTabs tabs={TABS} />
      <div className="records-head"><h1 className="records-title">Risk assessment templates</h1></div>
      {error ? <p className="records-error">{error}</p> : !list ? <p className="records-empty">Loading…</p> : !list.length ? (
        <p className="records-empty">No templates yet. Open a risk assessment and choose Save as template.</p>
      ) : (
        <table className="records-table">
          <thead><tr><th>Name</th><th>Created</th><th className="rm-actions">Actions</th></tr></thead>
          <tbody>
            {list.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{new Date(item.created_at).toLocaleDateString('en-GB')}</td>
                <td className="rm-actions">
                  <button type="button" className="rm-btn" onClick={() => rename(item)}>Rename</button>
                  <button type="button" className="rm-btn rm-btn-danger" onClick={() => remove(item)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import useToast from '../../components/ui/useToast';
import ModuleTabs from '../../components/ui/ModuleTabs';
import { TABS } from './tabs';
import '../toolbox-talk/RecordsPage.css';
import '../risk-management/RiskRecordsPage.css';

// add a line here (and use useOptions in the form) to manage another list
const LISTS = [{ key: 'inspection_type', name: 'Inspection types' }];

export default function ListsPage() {
  const toast = useToast();
  const [listKey, setListKey] = useState(LISTS[0].key);
  const [items, setItems] = useState(null);
  const [text, setText] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('option_lists')
      .select('id, label, position').eq('list_key', listKey).order('position');
    if (error) toast.error('Could not load the list', error.message);
    setItems(data || []);
  }, [listKey, toast]);

  useEffect(() => {
    load();
  }, [load]);

  // shows any error, then reloads so the screen matches the database
  async function run(request, done) {
    const { error } = await request;
    if (error) toast.error('Not saved', error.code === '23505' ? 'That entry is already in the list.' : error.message);
    else if (done) toast.success(done);
    await load();
    return !error;
  }

  // "Other" is always offered by the form itself
  const clean = (value) => (value || '').trim().replace(/^other$/i, '');

  async function add(e) {
    e.preventDefault();
    const label = clean(text);
    if (!label) return;
    const position = items.reduce((max, i) => Math.max(max, i.position), 0) + 1;
    if (await run(supabase.from('option_lists').insert([{ list_key: listKey, label, position }]), 'Added')) setText('');
  }

  function rename(item) {
    const label = clean(window.prompt('New name', item.label));
    if (!label || label === item.label) return;
    run(supabase.from('option_lists').update({ label }).eq('id', item.id), 'Renamed');
  }

  function remove(item) {
    if (!window.confirm(`Remove "${item.label}" from the list? Saved records keep it.`)) return;
    run(supabase.from('option_lists').delete().eq('id', item.id), 'Removed');
  }

  async function move(index, step) {
    const next = [...items];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    const results = await Promise.all(next.map((item, i) =>
      supabase.from('option_lists').update({ position: i + 1 }).eq('id', item.id)));
    await run(Promise.resolve(results.find((r) => r.error) || {}));
  }

  return (
    <div className="records rm-records">
      <ModuleTabs tabs={TABS} />
      <div className="records-head"><h1 className="records-title">Lists</h1></div>
      <p>
        <select value={listKey} onChange={(e) => { setItems(null); setListKey(e.target.value); }}>
          {LISTS.map((l) => <option key={l.key} value={l.key}>{l.name}</option>)}
        </select>
      </p>
      <form onSubmit={add}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="New entry" aria-label="New entry" />{' '}
        <button type="submit" className="rm-btn" disabled={!items}>Add</button>
      </form>
      {!items ? <p className="records-empty">Loading…</p> : !items.length ? <p className="records-empty">The list is empty.</p> : (
        <table className="records-table">
          <thead><tr><th>Entry</th><th>Actions</th></tr></thead>
          <tbody>
            {items.map((item, i) => (
              <tr key={item.id}>
                <td>{item.label}</td>
                <td>
                  <button type="button" className="rm-btn" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button type="button" className="rm-btn" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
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

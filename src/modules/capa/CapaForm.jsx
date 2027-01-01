import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { uploadEvidence } from '../../lib/storage';
import useToast from '../../components/ui/useToast';
import ModuleTabs from '../../components/ui/ModuleTabs';
import ListSelect from '../../components/ui/ListSelect';
import PhotoAttachments from '../../components/ui/PhotoAttachments';
import { SOURCES } from './sources';
import { TABS } from './tabs';
import './Capa.css';
import ConfirmModal from '../../components/ui/ConfirmModal';
import deleteCapa from './deleteCapa';

const EMPTY = { source_type: 'manual', source_id: null, source_ref: '', issue: '', root_cause: '', capa_type: '', capa_type_counts: '',
  action: '', owner: '', due_date: '', priority: '', priority_counts: '', status: '', status_counts: 'open',
  action_taken: '', verified_by: '', closed_date: '', attachments: [], photo_captions: {} };

export default function CapaPage() {
  const { id } = useParams();
  return <CapaForm key={id} id={id === 'new' ? null : id} />;
}

function CapaForm({ id }) {
  const toast = useToast();
  const navigate = useNavigate();
  const { state } = useLocation(); // filled in when raised from a record
  const [form, setForm] = useState(() => ({ ...EMPTY, ...(id ? null : state) }));
  const [choices, setChoices] = useState([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);

  async function remove() {
    try {
      await deleteCapa(id);
      toast.success('Action deleted', `CAPA-${form.record_no}`);
      navigate('/capa');
    } catch (err) {
      toast.error('Delete failed', err.message);
      setConfirming(false);
    }
  }

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    if (!id) return;
    supabase.from('capa_actions').select('*').eq('id', id).single().then(({ data, error }) => {
      if (error) return toast.error('Could not open the action', error.message);
      setForm(Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v ?? EMPTY[k] ?? ''])));
      setLoading(false);
    });
  }, [id, toast]);

  useEffect(() => {
    setChoices([]);
    SOURCES[form.source_type]?.load?.().then(setChoices).catch((err) => toast.error('Could not load sources', err.message));
  }, [form.source_type, toast]);

  async function addPhotos(files) {
    try {
      const urls = await Promise.all(files.map((file) => uploadEvidence(file)));
      setForm((f) => ({ ...f, attachments: [...f.attachments, ...urls] }));
    } catch (err) {
      toast.error('Upload failed', err.message);
    }
  }

  async function save(e) {
    e.preventDefault();
    if (!form.issue.trim()) return toast.error('Describe the issue', 'It is required.');
    const closed = form.status_counts === 'closed';
    setSaving(true);
    const { id: _id, record_no, created_at, ...row } = form;
    row.due_date = row.due_date || null;
    row.closed_date = closed ? row.closed_date || new Date().toLocaleDateString('en-CA') : null;
    row.status_counts = row.status_counts || 'open';
    row.updated_at = new Date().toISOString();
    const query = id ? supabase.from('capa_actions').update(row).eq('id', id) : supabase.from('capa_actions').insert([row]);
    const { data, error } = await query.select('record_no').single();
    setSaving(false);
    if (error) return toast.error('Save failed', error.message);
    toast.success('Action saved', `CAPA-${data.record_no}`);
    navigate('/capa');
  }

  const text = (label, key, props = {}) => (
    <label>{label}<input value={form[key]} onChange={(e) => set({ [key]: e.target.value })} {...props} /></label>
  );
  const area = (label, key) => (
    <label className="wide">{label}<textarea rows={3} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} /></label>
  );
  const list = (label, key, listKey) => (
    <label>{label}<ListSelect listKey={listKey} label={label} value={form[key]}
      onChange={(v, counts) => set({ [key]: v, [`${key}_counts`]: counts })} /></label>
  );
  const picked = choices.findIndex((c) => c.ref === form.source_ref);

  if (loading) return <p>Loading…</p>;

  return (
    <div className="capa">
      <ModuleTabs tabs={TABS} />
      <h1>{id ? `CAPA-${form.record_no}` : 'New action'}</h1>
      <form onSubmit={save}>
        <div className="capa-grid">
          <label>Source
            <select value={form.source_type} onChange={(e) => set({ source_type: e.target.value, source_id: null, source_ref: '' })}>
              {Object.entries(SOURCES).map(([key, s]) => <option key={key} value={key}>{s.name}</option>)}
            </select>
          </label>
          {form.source_type === 'manual' ? text('Reference (optional)', 'source_ref') : (
            <label>Record
              <select value={picked >= 0 ? picked : form.source_ref ? 'saved' : ''} onChange={(e) => {
                const c = choices[e.target.value];
                if (c) set({ source_id: c.id, source_ref: c.ref, issue: c.issue });
              }}>
                <option value="">Choose…</option>
                {picked < 0 && form.source_ref && <option value="saved">{form.source_ref}</option>}
                {choices.map((c, i) => <option key={c.ref} value={i}>{c.ref}: {c.issue.slice(0, 60)}</option>)}
              </select>
            </label>
          )}
          {area('Issue', 'issue')}
          {area('Root cause (optional)', 'root_cause')}
          {list('Type', 'capa_type', 'capa_type')}
          {list('Priority', 'priority', 'finding_priority')}
          {area('Action required', 'action')}
          {text('Action owner', 'owner')}
          {text('Due date', 'due_date', { type: 'date' })}
          {list('Status', 'status', 'action_status')}
          {text('Verified by', 'verified_by')}
        </div>
        <PhotoAttachments captions={form.photo_captions}
          onCaption={(url, value) => setForm((f) => ({ ...f, photo_captions: { ...f.photo_captions, [url]: value } }))}
          groups={[{ title: 'Evidence', urls: form.attachments, onAddFiles: addPhotos,
            onRemove: (url) => setForm((f) => ({ ...f, attachments: f.attachments.filter((u) => u !== url) })) }]} />
        <button type="submit" className="capa-btn no-print" disabled={saving}>{saving ? 'Saving…' : 'Save action'}</button>
        {id && <button type="button" className="capa-btn capa-btn-danger no-print" onClick={() => setConfirming(true)}>Delete</button>}
      </form>
      <ConfirmModal open={confirming} title="Delete this action?" message="Its evidence photos are removed too. This cannot be undone."
        confirmLabel="Delete" onConfirm={remove} onCancel={() => setConfirming(false)} />
    </div>
  );
}

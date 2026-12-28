import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { nextWorkerCode } from '../../lib/workerApi';
import useToast from '../../components/ui/useToast';
import ConfirmModal from '../../components/ui/ConfirmModal';
import './WorkerRegisterPage.css';

const EMPTY_WORKER = {
  worker_code: '',
  full_name: '',
  company: '',
  trade: '',
  id_number: '',
  phone: '',
  date_inducted: '',
  status: 'active',
  notes: '',
};

export default function WorkerRegisterPage() {
  const toast = useToast();
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_WORKER);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  async function load() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('workers')
        .select('*')
        .order('worker_code', { ascending: true });
      if (error) throw error;
      setWorkers(data || []);
    } catch (err) {
      toast.error('Load failed', err.message || 'Could not load workers.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredWorkers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workers.filter((w) => {
      if (statusFilter !== 'all' && (w.status || 'active') !== statusFilter) return false;
      if (!q) return true;
      const haystack = `${w.worker_code || ''} ${w.full_name || ''} ${w.company || ''} ${w.trade || ''} ${w.phone || ''}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [workers, search, statusFilter]);

  const hasActiveFilter = !!(search.trim() || statusFilter !== 'all');

  async function openAdd() {
    setEditing(null);
    setForm(EMPTY_WORKER);
    try {
      const code = await nextWorkerCode();
      setForm({ ...EMPTY_WORKER, worker_code: code });
    } catch {
      // leave code blank if the helper fails
    }
    setModalOpen(true);
  }

  function openEdit(worker) {
    setEditing(worker);
    setForm({
      worker_code: worker.worker_code || '',
      full_name: worker.full_name || '',
      company: worker.company || '',
      trade: worker.trade || '',
      id_number: worker.id_number || '',
      phone: worker.phone || '',
      date_inducted: worker.date_inducted || '',
      
      status: worker.status || 'active',
      notes: worker.notes || '',
    });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    setForm(EMPTY_WORKER);
  }

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSave(e) {
    e.preventDefault();

    if (!(form.full_name || '').trim()) {
      toast.error('Missing name', 'Enter the worker’s full name.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        worker_code: (form.worker_code || '').trim(),
        full_name: (form.full_name || '').trim(),
        company: (form.company || '').trim(),
        trade: (form.trade || '').trim(),
        id_number: (form.id_number || '').trim(),
        phone: (form.phone || '').trim(),
        date_inducted: form.date_inducted || null,
        status: form.status || 'active',
        notes: (form.notes || '').trim(),
        updated_at: new Date().toISOString(),
      };

      if (editing) {
        const { error } = await supabase
          .from('workers')
          .update(payload)
          .eq('id', editing.id);
        if (error) throw error;
        toast.success('Worker updated', 'Worker details saved.');
      } else {
        const { error } = await supabase.from('workers').insert([payload]);
        if (error) throw error;
        toast.success('Worker added', 'Worker added to the register.');
      }

      closeModal();
      await load();
    } catch (err) {
      toast.error('Save failed', err.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const { error } = await supabase
        .from('workers')
        .delete()
        .eq('id', deleteTarget.id);
      if (error) throw error;
      toast.success('Worker deleted', 'The worker was removed from the register.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="wr-page">
      <div className="wr-head">
        <h1 className="wr-title">Worker register</h1>
        <button type="button" className="wr-btn wr-btn-primary" onClick={openAdd}>
          + Add worker
        </button>
      </div>

      <div className="wr-filters">
        <label className="wr-filter-field wr-filter-search">
          <span>Search</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, code, contact, company, trade"
          />
        </label>

        <label className="wr-filter-field">
          <span>Status</span>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>

        {hasActiveFilter && (
          <button
            type="button"
            className="wr-clear"
            onClick={() => {
              setSearch('');
              setStatusFilter('all');
            }}
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <div className="wr-skeleton" aria-hidden="true">
          <div className="wr-skeleton-row" />
          <div className="wr-skeleton-row" />
          <div className="wr-skeleton-row" />
        </div>
      ) : workers.length === 0 ? (
        <p className="wr-empty">No workers yet. Click “+ Add worker” to start.</p>
      ) : filteredWorkers.length === 0 ? (
        <p className="wr-empty">No workers match the filter.</p>
      ) : (
        <table className="wr-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Contact</th>
              <th>Company</th>
              <th>Trade</th>
              <th className="wr-col-status">Status</th>
              <th className="wr-col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredWorkers.map((w) => (
              <tr key={w.id}>
                <td>{w.worker_code || '—'}</td>
                <td>{w.full_name || '—'}</td>
                <td>{w.phone ? <a href={`tel:${w.phone}`}>{w.phone}</a> : '—'}</td>
                <td>{w.company || '—'}</td>
                <td>{w.trade || '—'}</td>
                <td className="wr-col-status">
                  <span className={`wr-status wr-status-${w.status || 'active'}`}>
                    {w.status === 'inactive' ? 'Inactive' : 'Active'}
                  </span>
                </td>
                <td className="wr-col-actions">
                  <button type="button" className="wr-link" onClick={() => openEdit(w)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="wr-link wr-link-danger"
                    onClick={() => setDeleteTarget(w)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {modalOpen && (
        <div className="wr-modal-backdrop" onClick={closeModal}>
          <div className="wr-modal" onClick={(e) => e.stopPropagation()}>
            <div className="wr-modal-head">
              <h3 className="wr-modal-title">
                {editing ? 'Edit worker' : 'Add worker'}
              </h3>
              <button type="button" className="wr-modal-close" onClick={closeModal}>✕</button>
            </div>

            <form className="wr-modal-body" onSubmit={handleSave}>
              <div className="wr-modal-grid">
                <label className="wr-field">
                  <span>Worker code</span>
                  <input value={form.worker_code} onChange={update('worker_code')} placeholder="W-001" />
                </label>

                <label className="wr-field">
                  <span>Status</span>
                  <select value={form.status} onChange={update('status')}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>

                <label className="wr-field wr-field-wide">
                  <span>Full name</span>
                  <input value={form.full_name} onChange={update('full_name')} />
                </label>

                <label className="wr-field">
                  <span>Company / subcontractor</span>
                  <input value={form.company} onChange={update('company')} />
                </label>

                <label className="wr-field">
                  <span>Trade / role</span>
                  <input value={form.trade} onChange={update('trade')} />
                </label>

                <label className="wr-field">
                  <span>ID / passport number</span>
                  <input value={form.id_number} onChange={update('id_number')} />
                </label>

                <label className="wr-field">
                  <span>Phone</span>
                  <input value={form.phone} onChange={update('phone')} />
                </label>

                <label className="wr-field">
                  <span>Date inducted</span>
                  <input type="date" value={form.date_inducted} onChange={update('date_inducted')} />
                </label>

                

                <label className="wr-field wr-field-wide">
                  <span>Notes</span>
                  <input value={form.notes} onChange={update('notes')} />
                </label>
              </div>

              <div className="wr-modal-actions">
                <button type="button" className="wr-btn wr-btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="wr-btn wr-btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : editing ? 'Update worker' : 'Add worker'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete this worker?"
        message="This removes the worker from the register. Any existing records that mention this worker keep their saved names."
        confirmLabel="Delete worker"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
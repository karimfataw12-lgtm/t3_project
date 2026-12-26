import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  ensureManhourSettings,
  computeSummary,
} from '../../lib/manhourApi';
import useToast from '../../components/ui/useToast';
import ConfirmModal from '../../components/ui/ConfirmModal';
import './ManhoursPage.css';

const EMPTY_ENTRY = {
  date: '',
  work_area: '',
  workers: '',
  hours: '',
  notes: '',
  recorded_by: '',
};

const EMPTY_SETTINGS = {
  starting_safe_manhours: '',
  last_lti_date: '',
};

export default function ManhoursPage() {
  const toast = useToast();
  const [entries, setEntries] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_ENTRY);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [settingsForm, setSettingsForm] = useState(EMPTY_SETTINGS);
  const [savingSettings, setSavingSettings] = useState(false);

  const [search, setSearch] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  async function load() {
    setLoading(true);
    try {
      const settingsRow = await ensureManhourSettings();

      const { data, error } = await supabase
        .from('manhour_entries')
        .select('*')
        .order('date', { ascending: false });

      if (error) throw error;

      setSettings(settingsRow);
      setEntries(data || []);
      setSettingsForm({
        starting_safe_manhours: settingsRow.starting_safe_manhours ?? '',
        last_lti_date: settingsRow.last_lti_date || '',
      });
    } catch (err) {
      toast.error('Load failed', err.message || 'Could not load man-hours.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const summary = useMemo(() => computeSummary(entries, settings), [entries, settings]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (dateFrom && e.date && e.date < dateFrom) return false;
      if (dateTo && e.date && e.date > dateTo) return false;
      if (q) {
        const haystack = `${e.work_area || ''} ${e.recorded_by || ''} ${e.notes || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [entries, search, dateFrom, dateTo]);

  const hasActiveFilter = !!(search.trim() || dateFrom || dateTo);

  function entryTotal(workers, hours) {
    return (Number(workers) || 0) * (Number(hours) || 0);
  }

  /* ---------- Entry modal ---------- */

  function openAdd() {
    setEditing(null);
    setForm({ ...EMPTY_ENTRY, date: new Date().toISOString().slice(0, 10) });
    setModalOpen(true);
  }

  function openEdit(entry) {
    setEditing(entry);
    setForm({
      date: entry.date || '',
      work_area: entry.work_area || '',
      workers: entry.workers ?? '',
      hours: entry.hours ?? '',
      notes: entry.notes || '',
      recorded_by: entry.recorded_by || '',
    });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    setForm(EMPTY_ENTRY);
  }

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSave(e) {
    e.preventDefault();

    if (!form.date) {
      toast.error('Missing date', 'Enter the date for this entry.');
      return;
    }
    const workersNum = Number(form.workers) || 0;
    const hoursNum = Number(form.hours) || 0;
    if (workersNum <= 0 || hoursNum <= 0) {
      toast.error('Missing values', 'Enter number of workers and hours worked.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        date: form.date,
        work_area: (form.work_area || '').trim(),
        workers: workersNum,
        hours: hoursNum,
        total_manhours: workersNum * hoursNum,
        notes: (form.notes || '').trim(),
        recorded_by: (form.recorded_by || '').trim(),
        updated_at: new Date().toISOString(),
      };

      if (editing) {
        const { error } = await supabase
          .from('manhour_entries')
          .update(payload)
          .eq('id', editing.id);
        if (error) throw error;
        toast.success('Entry updated', 'Man-hour entry saved.');
      } else {
        const { error } = await supabase.from('manhour_entries').insert([payload]);
        if (error) throw error;
        toast.success('Entry added', 'Man-hour entry recorded.');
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
        .from('manhour_entries')
        .delete()
        .eq('id', deleteTarget.id);
      if (error) throw error;
      toast.success('Entry deleted', 'Man-hour entry removed.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
    } finally {
      setDeleting(false);
    }
  }

  /* ---------- Settings ---------- */

  function settingsUpdate(field) {
    return (e) => setSettingsForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function saveSettings() {
    if (!settings) return;
    setSavingSettings(true);
    try {
      const payload = {
        starting_safe_manhours: Number(settingsForm.starting_safe_manhours) || 0,
        last_lti_date: settingsForm.last_lti_date || null,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('manhour_settings')
        .update(payload)
        .eq('id', settings.id);
      if (error) throw error;

      toast.success('Settings saved', 'Safe man-hour settings updated.');
      await load();
    } catch (err) {
      toast.error('Save failed', err.message || 'Please try again.');
    } finally {
      setSavingSettings(false);
    }
  }

  return (
    <div className="mh-page">
      <div className="mh-head">
        <h1 className="mh-title">Man-hours</h1>
        <button type="button" className="mh-btn mh-btn-primary" onClick={openAdd}>
          + Add man-hour entry
        </button>
      </div>

      {/* Summary cards */}
      <div className="mh-cards">
        <div className="mh-card">
          <span className="mh-card-label">Total man-hours</span>
          <span className="mh-card-value">{summary.total.toLocaleString()}</span>
        </div>
        <div className="mh-card mh-card-safe">
          <span className="mh-card-label">Safe man-hours</span>
          <span className="mh-card-value">{summary.safe.toLocaleString()}</span>
        </div>
        <div className="mh-card">
          <span className="mh-card-label">Days since last LTI</span>
          <span className="mh-card-value">
            {summary.daysSinceLti === null ? 'No LTI recorded' : summary.daysSinceLti}
          </span>
        </div>
      </div>

      {/* Settings card */}
      <div className="mh-settings">
        <h2 className="mh-section-title">Safe man-hours settings</h2>
        <div className="mh-settings-grid">
          <label className="mh-field">
            <span>Starting safe man-hours</span>
            <input
              type="number"
              step="any"
              value={settingsForm.starting_safe_manhours}
              onChange={settingsUpdate('starting_safe_manhours')}
            />
          </label>
          <label className="mh-field">
            <span>Last LTI date</span>
            <input
              type="date"
              value={settingsForm.last_lti_date}
              onChange={settingsUpdate('last_lti_date')}
            />
          </label>
          <div className="mh-settings-actions">
            <button
              type="button"
              className="mh-btn mh-btn-primary"
              onClick={saveSettings}
              disabled={savingSettings}
            >
              {savingSettings ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </div>
        <p className="mh-settings-hint">
          Safe man-hours = starting number + man-hours recorded after the last LTI date.
          To reset on an LTI, set the last LTI date and (usually) starting safe man-hours to 0.
        </p>
      </div>

      {/* Filters */}
      <div className="mh-filters">
        <label className="mh-filter-field mh-filter-search">
          <span>Search</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Work area, recorded by, notes"
          />
        </label>

        <label className="mh-filter-field">
          <span>From</span>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </label>

        <label className="mh-filter-field">
          <span>To</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </label>

        {hasActiveFilter && (
          <button
            type="button"
            className="mh-clear"
            onClick={() => {
              setSearch('');
              setDateFrom('');
              setDateTo('');
            }}
          >
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <div className="mh-skeleton" aria-hidden="true">
          <div className="mh-skeleton-row" />
          <div className="mh-skeleton-row" />
          <div className="mh-skeleton-row" />
        </div>
      ) : entries.length === 0 ? (
        <p className="mh-empty">No man-hour entries yet. Click “+ Add man-hour entry” to start.</p>
      ) : filteredEntries.length === 0 ? (
        <p className="mh-empty">No entries match the filter.</p>
      ) : (
        <table className="mh-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Work area / platform</th>
              <th className="mh-col-num">Workers</th>
              <th className="mh-col-num">Hours</th>
              <th className="mh-col-num">Total man-hours</th>
              <th>Recorded by</th>
              <th className="mh-col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredEntries.map((e) => (
              <tr key={e.id}>
                <td>{e.date || '—'}</td>
                <td>{e.work_area || '—'}</td>
                <td className="mh-col-num">{e.workers ?? 0}</td>
                <td className="mh-col-num">{e.hours ?? 0}</td>
                <td className="mh-col-num mh-total-cell">{e.total_manhours ?? 0}</td>
                <td>{e.recorded_by || '—'}</td>
                <td className="mh-col-actions">
                  <button type="button" className="mh-link" onClick={() => openEdit(e)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="mh-link mh-link-danger"
                    onClick={() => setDeleteTarget(e)}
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
        <div className="mh-modal-backdrop" onClick={closeModal}>
          <div className="mh-modal" onClick={(ev) => ev.stopPropagation()}>
            <div className="mh-modal-head">
              <h3 className="mh-modal-title">
                {editing ? 'Edit man-hour entry' : 'Add man-hour entry'}
              </h3>
              <button type="button" className="mh-modal-close" onClick={closeModal}>✕</button>
            </div>

            <form className="mh-modal-body" onSubmit={handleSave}>
              <div className="mh-modal-grid">
                <label className="mh-field">
                  <span>Date</span>
                  <input type="date" value={form.date} onChange={update('date')} />
                </label>

                <label className="mh-field">
                  <span>Work area / platform</span>
                  <input value={form.work_area} onChange={update('work_area')} />
                </label>

                <label className="mh-field">
                  <span>Number of workers</span>
                  <input type="number" min="0" value={form.workers} onChange={update('workers')} />
                </label>

                <label className="mh-field">
                  <span>Hours worked</span>
                  <input type="number" step="any" min="0" value={form.hours} onChange={update('hours')} />
                </label>

                <div className="mh-field mh-field-wide mh-total-preview">
                  <span>Total man-hours (auto)</span>
                  <div className="mh-total-value">
                    {entryTotal(form.workers, form.hours).toLocaleString()}
                  </div>
                </div>

                <label className="mh-field mh-field-wide">
                  <span>Recorded by (name / role)</span>
                  <input value={form.recorded_by} onChange={update('recorded_by')} />
                </label>

                <label className="mh-field mh-field-wide">
                  <span>Notes</span>
                  <input value={form.notes} onChange={update('notes')} />
                </label>
              </div>

              <div className="mh-modal-actions">
                <button type="button" className="mh-btn mh-btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="mh-btn mh-btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : editing ? 'Update entry' : 'Save entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete this entry?"
        message="This removes the man-hour entry from the register. Totals and safe man-hours will recalculate."
        confirmLabel="Delete entry"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
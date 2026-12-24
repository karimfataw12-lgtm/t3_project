import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  MOVEMENT_TYPES,
  fetchStoreItemsWithVariants,
  applyMovementToStock,
  reverseMovementFromStock,
} from '../../lib/storeApi';
import useToast from '../../components/ui/useToast';
import ConfirmModal from '../../components/ui/ConfirmModal';
import './MovementsTab.css';

const TYPE_LABELS = {
  received: 'Received',
  issued: 'Issued',
  returned: 'Returned',
  damaged: 'Damaged',
  adjusted: 'Adjusted',
};

const EMPTY_MOVEMENT = {
  date: '',
  type: 'received',
  item_id: '',
  variant_id: '',
  qty: '',
  reference: '',
  person: '',
  note: '',
  recorded_by_name_role: '',
};

export default function MovementsTab() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMovement, setEditingMovement] = useState(null);
  const [form, setForm] = useState(EMPTY_MOVEMENT);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Filters
  const [filterItem, setFilterItem] = useState('');
  const [filterType, setFilterType] = useState('');
  const [search, setSearch] = useState('');

  async function load() {
    setLoading(true);
    try {
      const [itemsData, movementsRes] = await Promise.all([
        fetchStoreItemsWithVariants(),
        supabase
          .from('store_movements')
          .select('*')
          .order('created_at', { ascending: false }),
      ]);

      if (movementsRes.error) throw movementsRes.error;

      setItems(itemsData);
      setMovements(movementsRes.data || []);
    } catch (err) {
      toast.error('Load failed', err.message || 'Could not load movements.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === form.item_id) || null,
    [items, form.item_id]
  );

  const hasSizes = selectedItem ? !!selectedItem.has_sizes : false;
  const variants = selectedItem?.store_item_variants || [];

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movements.filter((m) => {
      if (filterItem && m.item_description !== filterItem) return false;
      if (filterType && m.type !== filterType) return false;
      if (q) {
        const haystack = `${m.item_description || ''} ${m.reference || ''} ${m.person || ''} ${m.item_size || ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [movements, filterItem, filterType, search]);

  const hasActiveFilter = !!(filterItem || filterType || search.trim());

  function clearFilters() {
    setFilterItem('');
    setFilterType('');
    setSearch('');
  }

  function openAdd() {
    setEditingMovement(null);
    setForm(EMPTY_MOVEMENT);
    setModalOpen(true);
  }

  function openEdit(m) {
    setEditingMovement(m);
    setForm({
      date: m.date || '',
      type: m.type || 'received',
      item_id: m.item_id || '',
      variant_id: m.variant_id || '',
      qty: m.qty ?? '',
      reference: m.reference || '',
      person: m.person || '',
      note: m.note || '',
      recorded_by_name_role: m.recorded_by_name_role || '',
    });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingMovement(null);
    setForm(EMPTY_MOVEMENT);
  }

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function handleItemChange(e) {
    setForm((f) => ({ ...f, item_id: e.target.value, variant_id: '' }));
  }

  async function handleSave(e) {
    e.preventDefault();

    if (!form.item_id) {
      toast.error('Missing item', 'Select an item.');
      return;
    }
    if (hasSizes && !form.variant_id) {
      toast.error('Missing size', 'Select a size variant.');
      return;
    }
    if (!form.qty || Number(form.qty) === 0) {
      toast.error('Missing quantity', 'Enter a quantity other than zero.');
      return;
    }

    const variant = hasSizes
      ? variants.find((v) => v.id === form.variant_id)
      : null;

    const payload = {
      date: form.date || null,
      type: form.type,
      item_id: form.item_id,
      variant_id: hasSizes ? form.variant_id : null,
      item_description: selectedItem?.description || '',
      item_size: hasSizes ? variant?.size || '' : '',
      qty: Number(form.qty),
      reference: form.reference,
      person: form.person,
      note: form.note,
      recorded_by_name_role: form.recorded_by_name_role,
    };

    setSaving(true);
    try {
      if (editingMovement) {
        await reverseMovementFromStock(editingMovement);

        const { error } = await supabase
          .from('store_movements')
          .update(payload)
          .eq('id', editingMovement.id);
        if (error) throw error;

        await applyMovementToStock(payload);

        toast.success('Movement updated', 'Stock quantity adjusted.');
      } else {
        const { error } = await supabase.from('store_movements').insert([payload]);
        if (error) throw error;

        await applyMovementToStock(payload);

        toast.success('Movement saved', 'Stock quantity updated.');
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
      await reverseMovementFromStock(deleteTarget);

      const { error } = await supabase
        .from('store_movements')
        .delete()
        .eq('id', deleteTarget.id);
      if (error) throw error;

      toast.success('Movement deleted', 'Stock quantity reversed.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="stm">
      <div className="stm-head">
        <h2 className="stm-title">Stock movements</h2>
        <button type="button" className="stm-btn stm-btn-primary" onClick={openAdd}>
          + Record movement
        </button>
      </div>

      <div className="stm-filters">
        <label className="stm-filter-field">
          <span>Item</span>
          <select value={filterItem} onChange={(e) => setFilterItem(e.target.value)}>
            <option value="">All items</option>
            {items.map((item) => (
              <option key={item.id} value={item.description}>
                {item.description}
              </option>
            ))}
          </select>
        </label>

        <label className="stm-filter-field">
          <span>Type</span>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="">All types</option>
            {MOVEMENT_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </label>

        <label className="stm-filter-field stm-filter-search">
          <span>Search</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Item, size, reference, person"
          />
        </label>

        {hasActiveFilter && (
          <button type="button" className="stm-clear" onClick={clearFilters}>
            Clear
          </button>
        )}
      </div>

      {loading ? (
        <div className="stm-skeleton" aria-hidden="true">
          <div className="stm-skeleton-row" />
          <div className="stm-skeleton-row" />
          <div className="stm-skeleton-row" />
        </div>
      ) : movements.length === 0 ? (
        <p className="stm-empty">No movements yet. Click “+ Record movement” to begin.</p>
      ) : filteredMovements.length === 0 ? (
        <p className="stm-empty">No movements match the filter.</p>
      ) : (
        <table className="stm-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Type</th>
              <th>Item</th>
              <th>Size</th>
              <th className="stm-col-num">Qty</th>
              <th>Reference</th>
              <th>Person</th>
              <th className="stm-col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredMovements.map((m) => (
              <tr key={m.id}>
                <td>{m.date || '—'}</td>
                <td>
                  <span className={`stm-type stm-type-${m.type}`}>
                    {TYPE_LABELS[m.type] || m.type}
                  </span>
                </td>
                <td>{m.item_description || '—'}</td>
                <td>{m.item_size || '—'}</td>
                <td className="stm-col-num">{m.qty ?? 0}</td>
                <td>{m.reference || '—'}</td>
                <td>{m.person || '—'}</td>
                <td className="stm-col-actions">
                  <button type="button" className="stm-link" onClick={() => openEdit(m)}>
                    Edit
                  </button>
                  <button
                    type="button"
                    className="stm-link stm-link-danger"
                    onClick={() => setDeleteTarget(m)}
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
        <div className="stm-modal-backdrop" onClick={closeModal}>
          <div className="stm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="stm-modal-head">
              <h3 className="stm-modal-title">
                {editingMovement ? 'Edit stock movement' : 'Record stock movement'}
              </h3>
              <button type="button" className="stm-modal-close" onClick={closeModal}>✕</button>
            </div>

            <form className="stm-modal-body" onSubmit={handleSave}>
              <div className="stm-modal-grid">
                <label className="stm-field">
                  <span>Date</span>
                  <input type="date" value={form.date} onChange={update('date')} />
                </label>

                <label className="stm-field">
                  <span>Movement type</span>
                  <select value={form.type} onChange={update('type')}>
                    {MOVEMENT_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </label>

                <label className="stm-field stm-field-wide">
                  <span>Item</span>
                  <select value={form.item_id} onChange={handleItemChange}>
                    <option value="">Select item…</option>
                    {items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.description}
                      </option>
                    ))}
                  </select>
                </label>

                {hasSizes && (
                  <label className="stm-field stm-field-wide">
                    <span>Size</span>
                    <select
                      value={form.variant_id}
                      onChange={update('variant_id')}
                      disabled={!selectedItem}
                    >
                      <option value="">Select size…</option>
                      {variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.size || '(no size)'} — qty {v.quantity ?? 0}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="stm-field">
                  <span>Qty</span>
                  <input type="number" step="any" value={form.qty} onChange={update('qty')} />
                </label>

                <label className="stm-field">
                  <span>Reference</span>
                  <input
                    value={form.reference}
                    onChange={update('reference')}
                    placeholder="e.g. T3-F24-... / requisition"
                  />
                </label>

                <label className="stm-field">
                  <span>Person (optional)</span>
                  <input value={form.person} onChange={update('person')} />
                </label>

                <label className="stm-field stm-field-wide">
                  <span>Note</span>
                  <input value={form.note} onChange={update('note')} />
                </label>

                <label className="stm-field">
                  <span>Recorded by (name / role)</span>
                  <input
                    value={form.recorded_by_name_role}
                    onChange={update('recorded_by_name_role')}
                  />
                </label>
              </div>

              <div className="stm-modal-actions">
                <button type="button" className="stm-btn stm-btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="stm-btn stm-btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : editingMovement ? 'Update movement' : 'Save movement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete this movement?"
        message="This will delete the movement record and reverse its effect on the stock quantity."
        confirmLabel="Delete movement"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
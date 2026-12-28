import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  fetchStoreItemsWithVariants,
  itemTotal,
  itemStatus,
} from '../../lib/storeApi';
import useToast from '../../components/ui/useToast';
import ConfirmModal from '../../components/ui/ConfirmModal';
import './StockTab.css';

const EMPTY_ITEM = {
  description: '',
  unit: '',
  min_level: '',
  location: '',
  has_sizes: false,
  quantity: '',
  variants: [{ size: '', quantity: '' }],
};

export default function StockTab() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemForm, setItemForm] = useState(EMPTY_ITEM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');

  async function load() {
    setLoading(true);
    try {
      const data = await fetchStoreItemsWithVariants();
      setItems(data);
    } catch (err) {
      toast.error('Load failed', err.message || 'Could not load stock.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // switching "has sizes" on an item that holds stock would lose it
  const hasStock = !!editingItem && (editingItem.has_sizes
    ? (editingItem.store_item_variants || []).some((v) => Number(v.quantity) !== 0)
    : Number(editingItem.quantity) !== 0);

  function openAdd() {
    setEditingItem(null);
    setItemForm(EMPTY_ITEM);
    setModalOpen(true);
  }

  function openEdit(item) {
    setEditingItem(item);
    setItemForm({
      description: item.description || '',
      unit: item.unit || '',
      min_level: item.min_level ?? '',
      location: item.location || '',
      has_sizes: !!item.has_sizes,
      quantity: item.quantity ?? '',
      variants:
        item.has_sizes && item.store_item_variants?.length
          ? item.store_item_variants.map((v) => ({
              id: v.id,
              size: v.size || '',
              quantity: v.quantity ?? '',
            }))
          : [{ size: '', quantity: '' }],
    });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditingItem(null);
    setItemForm(EMPTY_ITEM);
  }

  function formUpdate(field) {
    return (e) => {
      const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
      setItemForm((f) => ({ ...f, [field]: value }));
    };
  }

  function variantChange(index, field, value) {
    setItemForm((f) => {
      const variants = f.variants.map((v, i) =>
        i === index ? { ...v, [field]: value } : v
      );
      return { ...f, variants };
    });
  }

  function addVariantRow() {
    setItemForm((f) => ({ ...f, variants: [...f.variants, { size: '', quantity: '' }] }));
  }

  function removeVariantRow(index) {
    setItemForm((f) => ({
      ...f,
      variants: f.variants.filter((_, i) => i !== index),
    }));
  }

  async function handleSave(e) {
    e.preventDefault();

    if (!itemForm.description.trim()) {
      toast.error('Missing item', 'Enter an item name.');
      return;
    }

    if (itemForm.has_sizes) {
      const cleanVariants = itemForm.variants
        .filter((v) => String(v.size || '').trim() !== '')
        .map((v) => ({
          id: v.id,
          size: String(v.size).trim(),
          quantity: Number(v.quantity) || 0,
        }));

      if (cleanVariants.length === 0) {
        toast.error('Missing sizes', 'Add at least one size, or turn off “has sizes”.');
        return;
      }

      setSaving(true);
      try {
        const itemPayload = {
          description: itemForm.description.trim(),
          unit: itemForm.unit.trim(),
          min_level: Number(itemForm.min_level) || 0,
          location: itemForm.location.trim(),
          has_sizes: true,
          updated_at: new Date().toISOString(),
        };
        if (!editingItem) itemPayload.quantity = 0;

        let itemId = editingItem?.id;

        if (editingItem) {
          const { error } = await supabase
            .from('store_items')
            .update(itemPayload)
            .eq('id', itemId);
          if (error) throw error;
        } else {
          const { data, error } = await supabase
            .from('store_items')
            .insert([itemPayload])
            .select()
            .single();
          if (error) throw error;
          itemId = data.id;
        }

        if (editingItem) {
          const existingIds = (editingItem.store_item_variants || []).map((v) => v.id);
          const keptIds = cleanVariants.filter((v) => v.id).map((v) => v.id);
          const toDelete = existingIds.filter((id) => !keptIds.includes(id));
          if (toDelete.length) {
            const { error } = await supabase
              .from('store_item_variants')
              .delete()
              .in('id', toDelete);
            if (error) throw error;
          }
        }

        for (const v of cleanVariants) {
          if (v.id) {
            const { error } = await supabase
              .from('store_item_variants')
              .update({
                size: v.size,
                updated_at: new Date().toISOString(),
              })
              .eq('id', v.id);
            if (error) throw error;
          } else {
            const { error } = await supabase
              .from('store_item_variants')
              .insert([{ item_id: itemId, size: v.size, quantity: v.quantity }]);
            if (error) throw error;
          }
        }

        toast.success(
          editingItem ? 'Item updated' : 'Item added',
          editingItem ? 'Stock item and sizes saved.' : 'Stock item and sizes added.'
        );
        closeModal();
        await load();
      } catch (err) {
        toast.error('Save failed', err.message || 'Please try again.');
      } finally {
        setSaving(false);
      }
      return;
    }

    setSaving(true);
    try {
      const payload = {
        description: itemForm.description.trim(),
        unit: itemForm.unit.trim(),
        min_level: Number(itemForm.min_level) || 0,
        location: itemForm.location.trim(),
        has_sizes: false,
        quantity: Number(itemForm.quantity) || 0,
        updated_at: new Date().toISOString(),
      };

      if (editingItem) {
        // stock only changes through movements
        delete payload.quantity;
        const { error } = await supabase
          .from('store_items')
          .update(payload)
          .eq('id', editingItem.id);
        if (error) throw error;

        if (editingItem.store_item_variants?.length) {
          const { error: delError } = await supabase
            .from('store_item_variants')
            .delete()
            .eq('item_id', editingItem.id);
          if (delError) throw delError;
        }

        toast.success('Item updated', 'Stock item saved.');
      } else {
        const { error } = await supabase.from('store_items').insert([payload]);
        if (error) throw error;
        toast.success('Item added', 'Stock item added to the register.');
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
        .from('store_items')
        .delete()
        .eq('id', deleteTarget.id);
      if (error) throw error;
      toast.success('Item deleted', 'The item and its sizes were removed.');
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
    } finally {
      setDeleting(false);
    }
  }

  const filteredItems = items.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const haystack = `${item.description || ''} ${item.location || ''}`.toLowerCase();
    return haystack.includes(q);
  });

  return (
    <div className="st-stock">
      <div className="st-stock-filter">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search item name or location"
        />
        {search.trim() && (
          <button type="button" className="st-clear" onClick={() => setSearch('')}>
            Clear
          </button>
        )}
      </div>

      <div className="st-stock-head">
        <h2 className="st-section-title">Stock register</h2>
        <button type="button" className="st-btn st-btn-primary" onClick={openAdd}>
          + Add PPE item
        </button>
      </div>

      {loading ? (
        <div className="st-skeleton" aria-hidden="true">
          <div className="st-skeleton-row" />
          <div className="st-skeleton-row" />
          <div className="st-skeleton-row" />
        </div>
      ) : items.length === 0 ? (
        <p className="st-empty">No stock items yet. Click “+ Add PPE item” to start.</p>
      ) : filteredItems.length === 0 ? (
        <p className="st-empty">No items match the search.</p>
      ) : (
        <table className="st-table">
          <thead>
            <tr>
              <th>Item name</th>
              <th>Unit</th>
              <th className="st-col-num">Total qty</th>
              <th className="st-col-num">Min</th>
              <th>Location / store ref.</th>
              <th className="st-col-num">Status</th>
              <th className="st-col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.map((item) => {
              const status = itemStatus(item);
              return (
                <tr key={item.id}>
                  <td>
                    <span className="st-item-name">{item.description}</span>
                    {item.has_sizes && (
                      <span className="st-item-sizes">
                        {(item.store_item_variants || [])
                          .map((v) => `${v.size || '—'} (${v.quantity ?? 0})`)
                          .join(' · ')}
                      </span>
                    )}
                  </td>
                  <td>{item.unit || '—'}</td>
                  <td className="st-col-num">{itemTotal(item)}</td>
                  <td className="st-col-num">{item.min_level ?? 0}</td>
                  <td>{item.location || '—'}</td>
                  <td className="st-col-num">
                    <span className={`st-status st-status-${status}`}>
                      {status === 'in' ? 'In stock' : status === 'low' ? 'Low' : 'Out'}
                    </span>
                  </td>
                  <td className="st-col-actions">
                    <button type="button" className="st-link" onClick={() => openEdit(item)}>
                      Edit
                    </button>
                    <button
                      type="button"
                      className="st-link st-link-danger"
                      onClick={() => setDeleteTarget(item)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {modalOpen && (
        <div className="st-modal-backdrop" onClick={closeModal}>
          <div className="st-modal" onClick={(e) => e.stopPropagation()}>
            <div className="st-modal-head">
              <h3 className="st-modal-title">
                {editingItem ? 'Edit PPE item' : 'Add PPE item'}
              </h3>
              <button type="button" className="st-modal-close" onClick={closeModal}>✕</button>
            </div>

            <form className="st-modal-body" onSubmit={handleSave}>
              <div className="st-modal-grid">
                <label className="st-field st-field-wide">
                  <span>Item name</span>
                  <input
                    value={itemForm.description}
                    onChange={formUpdate('description')}
                    placeholder="e.g. Safety boots / Coveralls / Earplugs"
                  />
                </label>

                <label className="st-field">
                  <span>Unit</span>
                  <input
                    value={itemForm.unit}
                    onChange={formUpdate('unit')}
                    placeholder="pair / pcs / set"
                  />
                </label>

                <label className="st-field">
                  <span>Min</span>
                  <input
                    type="number"
                    step="any"
                    value={itemForm.min_level}
                    onChange={formUpdate('min_level')}
                  />
                </label>

                <label className="st-field st-field-wide">
                  <span>Location / store ref.</span>
                  <input
                    value={itemForm.location}
                    onChange={formUpdate('location')}
                  />
                </label>
              </div>

              {editingItem && (
                <p style={{ fontSize: 12, margin: '8px 0' }}>
                  To change stock, record a movement (Received, or Adjusted with a minus to reduce).
                  A size with stock can’t be removed.
                </p>
              )}

              {!itemForm.has_sizes && (
                <label className="st-field st-qty-field">
                  <span>Qty</span>
                  <input
                    type="number"
                    step="any"
                    value={itemForm.quantity}
                    onChange={formUpdate('quantity')}
                    readOnly={!!editingItem}
                    title={editingItem ? 'Change stock with a movement' : undefined}
                  />
                </label>
              )}

              <label className="st-toggle-row">
                <input
                  type="checkbox"
                  checked={itemForm.has_sizes}
                  onChange={formUpdate('has_sizes')}
                  disabled={hasStock}
                />
                <span>This item has sizes or variants</span>
              </label>

              {itemForm.has_sizes && (
                <div className="st-variants-editor">
                  <div className="st-variants-editor-head">
                    <span>Size</span>
                    <span>Qty</span>
                    <span />
                  </div>

                  {itemForm.variants.map((v, idx) => (
                    <div className="st-variants-editor-row" key={v.id || idx}>
                      <input
                        className="st-variant-input"
                        placeholder="Size (e.g. 42 / M / XL)"
                        value={v.size}
                        onChange={(e) => variantChange(idx, 'size', e.target.value)}
                      />
                      <input
                        className="st-variant-input st-variant-qty"
                        type="number"
                        step="any"
                        placeholder="Qty"
                        value={v.quantity}
                        onChange={(e) => variantChange(idx, 'quantity', e.target.value)}
                        readOnly={!!v.id}
                        title={v.id ? 'Change stock with a movement' : undefined}
                      />
                      <button
                        type="button"
                        className="st-link st-link-danger"
                        onClick={() => removeVariantRow(idx)}
                        disabled={itemForm.variants.length === 1 || (!!v.id && Number(v.quantity) !== 0)}
                      >
                        ✕
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="st-add-variant"
                    onClick={addVariantRow}
                  >
                    + Add size
                  </button>
                </div>
              )}

              <div className="st-modal-actions">
                <button type="button" className="st-btn st-btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="st-btn st-btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : editingItem ? 'Update item' : 'Add item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete this item?"
        message="This removes the item and all its size variants from the stock register. Movement history keeps item/size snapshots."
        confirmLabel="Delete item"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
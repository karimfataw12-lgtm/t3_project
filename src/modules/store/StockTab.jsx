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
};

export default function StockTab() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState({});
  const [itemForm, setItemForm] = useState(EMPTY_ITEM);
  const [itemEditId, setItemEditId] = useState(null);
  const [variantForm, setVariantForm] = useState({ item_id: '', size: '', quantity: '' });
  const [variantEditId, setVariantEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { kind: 'item'|'variant', data }
  const [deleting, setDeleting] = useState(false);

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

  function toggleExpand(id) {
    setExpanded((e) => ({ ...e, [id]: !e[id] }));
  }

  /* ---------- Item master ---------- */

  function itemUpdate(field) {
    return (e) => setItemForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function startItemEdit(item) {
    setItemEditId(item.id);
    setItemForm({
      description: item.description || '',
      unit: item.unit || '',
      min_level: item.min_level ?? '',
      location: item.location || '',
    });
  }

  function cancelItemEdit() {
    setItemEditId(null);
    setItemForm(EMPTY_ITEM);
  }

  async function saveItem(e) {
    e.preventDefault();
    if (!itemForm.description.trim()) {
      toast.error('Missing item', 'Enter an item description.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        description: itemForm.description.trim(),
        unit: itemForm.unit.trim(),
        min_level: Number(itemForm.min_level) || 0,
        location: itemForm.location.trim(),
        updated_at: new Date().toISOString(),
      };

      if (itemEditId) {
        const { error } = await supabase.from('store_items').update(payload).eq('id', itemEditId);
        if (error) throw error;
        toast.success('Item updated', 'Item saved.');
      } else {
        const { data, error } = await supabase.from('store_items').insert([payload]).select().single();
        if (error) throw error;
        toast.success('Item added', 'Now add its size variants.');
        setExpanded((exp) => ({ ...exp, [data.id]: true }));
      }

      cancelItemEdit();
      await load();
    } catch (err) {
      toast.error('Save failed', err.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  /* ---------- Variants ---------- */

  function variantUpdate(field) {
    return (e) => setVariantForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function startVariantAdd(itemId) {
    setVariantEditId(null);
    setVariantForm({ item_id: itemId, size: '', quantity: '' });
    setExpanded((e) => ({ ...e, [itemId]: true }));
  }

  function startVariantEdit(itemId, variant) {
    setVariantEditId(variant.id);
    setVariantForm({
      item_id: itemId,
      size: variant.size || '',
      quantity: variant.quantity ?? '',
    });
    setExpanded((e) => ({ ...e, [itemId]: true }));
  }

  async function saveVariant(e) {
    e.preventDefault();
    if (!variantForm.item_id) return;
    if (!variantForm.size.trim()) {
      toast.error('Missing size', 'Enter a size for this variant.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        item_id: variantForm.item_id,
        size: variantForm.size.trim(),
        quantity: Number(variantForm.quantity) || 0,
        updated_at: new Date().toISOString(),
      };

      if (variantEditId) {
        const { error } = await supabase
          .from('store_item_variants')
          .update(payload)
          .eq('id', variantEditId);
        if (error) throw error;
        toast.success('Size updated', 'Variant saved.');
      } else {
        const { error } = await supabase.from('store_item_variants').insert([payload]);
        if (error) throw error;
        toast.success('Size added', 'Variant added.');
      }

      setVariantEditId(null);
      setVariantForm({ item_id: '', size: '', quantity: '' });
      await load();
    } catch (err) {
      toast.error('Save failed', err.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  /* ---------- Delete ---------- */

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'item') {
        const { error } = await supabase
          .from('store_items')
          .delete()
          .eq('id', deleteTarget.data.id);
        if (error) throw error;
        toast.success('Item deleted', 'The item and its sizes were removed.');
      } else {
        const { error } = await supabase
          .from('store_item_variants')
          .delete()
          .eq('id', deleteTarget.data.id);
        if (error) throw error;
        toast.success('Size deleted', 'The variant was removed.');
      }
      setDeleteTarget(null);
      await load();
    } catch (err) {
      toast.error('Delete failed', err.message || 'Please try again.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="st-stock">
      {/* Item master form */}
      <form className="st-stock-form" onSubmit={saveItem}>
        <h2 className="st-section-title">
          {itemEditId ? 'Edit item' : 'Add item'}
        </h2>

        <div className="st-stock-grid">
          <label className="st-field st-field-wide">
            <span>Item description</span>
            <input value={itemForm.description} onChange={itemUpdate('description')} placeholder="e.g. Safety boots / Coveralls / Gloves" />
          </label>
          <label className="st-field">
            <span>Unit</span>
            <input value={itemForm.unit} onChange={itemUpdate('unit')} placeholder="pair / pcs / set" />
          </label>
          <label className="st-field">
            <span>Minimum level (all sizes)</span>
            <input type="number" step="any" value={itemForm.min_level} onChange={itemUpdate('min_level')} />
          </label>
          <label className="st-field">
            <span>Location / store ref.</span>
            <input value={itemForm.location} onChange={itemUpdate('location')} />
          </label>
        </div>

        <div className="st-stock-form-actions">
          {itemEditId && (
            <button type="button" className="st-btn st-btn-ghost" onClick={cancelItemEdit}>
              Cancel
            </button>
          )}
          <button type="submit" className="st-btn st-btn-primary" disabled={saving}>
            {saving ? 'Saving…' : itemEditId ? 'Update item' : 'Add item'}
          </button>
        </div>
      </form>

      {/* Stock register */}
      <div className="st-stock-list">
        <h2 className="st-section-title">Stock register</h2>

        {loading ? (
          <div className="st-skeleton" aria-hidden="true">
            <div className="st-skeleton-row" />
            <div className="st-skeleton-row" />
            <div className="st-skeleton-row" />
          </div>
        ) : items.length === 0 ? (
          <p className="st-empty">No stock items yet. Add an item above, then add its sizes.</p>
        ) : (
          <div className="st-itemlist">
            <div className="st-itemlist-head">
              <span className="st-col-toggle" />
              <span className="st-col-desc">Item description</span>
              <span className="st-col-unit">Unit</span>
              <span className="st-col-num">Total qty</span>
              <span className="st-col-num">Min level</span>
              <span className="st-col-loc">Location / store ref.</span>
              <span className="st-col-status">Status</span>
              <span className="st-col-actions">Actions</span>
            </div>

            {items.map((item) => {
              const status = itemStatus(item);
              const isOpen = !!expanded[item.id];
              return (
                <div className="st-item" key={item.id}>
                  <div className="st-item-row">
                    <button
                      type="button"
                      className="st-col-toggle st-toggle"
                      onClick={() => toggleExpand(item.id)}
                      aria-label={isOpen ? 'Collapse sizes' : 'Expand sizes'}
                    >
                      {isOpen ? '▾' : '▸'}
                    </button>
                    <span className="st-col-desc">{item.description}</span>
                    <span className="st-col-unit">{item.unit || '—'}</span>
                    <span className="st-col-num">{itemTotal(item)}</span>
                    <span className="st-col-num">{item.min_level ?? 0}</span>
                    <span className="st-col-loc">{item.location || '—'}</span>
                    <span className="st-col-status">
                      <span className={`st-status st-status-${status}`}>
                        {status === 'in' ? 'In stock' : status === 'low' ? 'Low' : 'Out'}
                      </span>
                    </span>
                    <span className="st-col-actions">
                      <button type="button" className="st-link" onClick={() => startItemEdit(item)}>Edit</button>
                      <button type="button" className="st-link st-link-danger" onClick={() => setDeleteTarget({ kind: 'item', data: item })}>Delete</button>
                    </span>
                  </div>

                  {isOpen && (
                    <div className="st-variants">
                      {(item.store_item_variants || []).length === 0 ? (
                        <p className="st-variants-empty">No sizes yet.</p>
                      ) : (
                        <table className="st-variant-table">
                          <thead>
                            <tr>
                              <th>Size</th>
                              <th className="st-col-num">Qty</th>
                              <th className="st-col-actions">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {item.store_item_variants.map((v) => (
                              <tr key={v.id}>
                                <td>{v.size || '—'}</td>
                                <td className="st-col-num">{v.quantity ?? 0}</td>
                                <td className="st-col-actions">
                                  <button type="button" className="st-link" onClick={() => startVariantEdit(item.id, v)}>Edit</button>
                                  <button type="button" className="st-link st-link-danger" onClick={() => setDeleteTarget({ kind: 'variant', data: v })}>Delete</button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}

                      <form className="st-variant-form" onSubmit={saveVariant}>
                        <span className="st-variant-form-title">
                          {variantEditId ? 'Edit size' : 'Add size'}
                        </span>
                        <input
                          className="st-variant-input"
                          placeholder="Size (e.g. 42 / M / XL)"
                          value={variantForm.item_id === item.id ? variantForm.size : ''}
                          onChange={(e) => {
                            if (variantForm.item_id !== item.id || !variantEditId) {
                              setVariantEditId(null);
                              setVariantForm({ item_id: item.id, size: e.target.value, quantity: '' });
                            } else {
                              variantUpdate('size')(e);
                            }
                          }}
                        />
                        <input
                          className="st-variant-input st-variant-qty"
                          type="number"
                          step="any"
                          placeholder="Qty"
                          value={variantForm.item_id === item.id ? variantForm.quantity : ''}
                          onChange={(e) => {
                            if (variantForm.item_id !== item.id) {
                              setVariantForm({ item_id: item.id, size: '', quantity: e.target.value });
                            } else {
                              variantUpdate('quantity')(e);
                            }
                          }}
                        />
                        <button type="submit" className="st-btn st-btn-primary st-variant-submit" disabled={saving}>
                          {variantEditId ? 'Update' : 'Add'}
                        </button>
                        {variantEditId && variantForm.item_id === item.id && (
                          <button
                            type="button"
                            className="st-btn st-btn-ghost st-variant-submit"
                            onClick={() => {
                              setVariantEditId(null);
                              setVariantForm({ item_id: '', size: '', quantity: '' });
                            }}
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          className="st-link"
                          onClick={() => startVariantAdd(item.id)}
                        >
                          Clear
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title={deleteTarget?.kind === 'item' ? 'Delete this item?' : 'Delete this size?'}
        message={
          deleteTarget?.kind === 'item'
            ? 'This removes the item and all its size variants from the stock register. Movement history keeps item/size snapshots.'
            : 'This removes this size variant from the item. Movement history keeps size snapshots.'
        }
        confirmLabel={deleteTarget?.kind === 'item' ? 'Delete item' : 'Delete size'}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
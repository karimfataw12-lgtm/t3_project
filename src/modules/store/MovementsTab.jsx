import { useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
  MOVEMENT_TYPES,
  fetchStoreItemsWithVariants,
  applyMovementToVariant,
} from '../../lib/storeApi';
import useToast from '../../components/ui/useToast';
import './MovementsTab.css';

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
  const [form, setForm] = useState(EMPTY_MOVEMENT);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchStoreItemsWithVariants()
      .then(setItems)
      .catch((err) => toast.error('Load failed', err.message || 'Could not load items.'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === form.item_id) || null,
    [items, form.item_id]
  );

  const variants = selectedItem?.store_item_variants || [];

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
    if (!form.variant_id) {
      toast.error('Missing size', 'Select a size variant.');
      return;
    }
    if (!form.qty || Number(form.qty) === 0) {
      toast.error('Missing quantity', 'Enter a quantity other than zero.');
      return;
    }

    const variant = variants.find((v) => v.id === form.variant_id);

    setSaving(true);
    try {
      const payload = {
        date: form.date || null,
        type: form.type,
        item_id: form.item_id,
        variant_id: form.variant_id,
        item_description: selectedItem?.description || '',
        item_size: variant?.size || '',
        qty: Number(form.qty),
        reference: form.reference,
        person: form.person,
        note: form.note,
        recorded_by_name_role: form.recorded_by_name_role,
      };

      const { error } = await supabase.from('store_movements').insert([payload]);
      if (error) throw error;

      await applyMovementToVariant(payload);

      toast.success('Movement saved', 'Stock quantity updated.');
      setForm((f) => ({
        ...EMPTY_MOVEMENT,
        date: f.date,
        type: f.type,
      }));
    } catch (err) {
      toast.error('Save failed', err.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="st-movements">
      <form className="st-movement-form" onSubmit={handleSave}>
        <h2 className="st-section-title">Record stock movement</h2>

        <div className="st-movement-grid">
          <label className="st-field">
            <span>Date</span>
            <input type="date" value={form.date} onChange={update('date')} />
          </label>

          <label className="st-field">
            <span>Movement type</span>
            <select value={form.type} onChange={update('type')}>
              {MOVEMENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </label>

          <label className="st-field">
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

          <label className="st-field">
            <span>Size</span>
            <select
              value={form.variant_id}
              onChange={update('variant_id')}
              disabled={!selectedItem}
            >
              <option value="">{selectedItem ? 'Select size…' : 'Select item first'}</option>
              {variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.size || '(no size)'} — qty {v.quantity ?? 0}
                </option>
              ))}
            </select>
          </label>

          <label className="st-field">
            <span>Qty</span>
            <input type="number" step="any" value={form.qty} onChange={update('qty')} />
          </label>

          <label className="st-field">
            <span>Reference</span>
            <input
              value={form.reference}
              onChange={update('reference')}
              placeholder="e.g. T3-F24-... / requisition"
            />
          </label>

          <label className="st-field">
            <span>Person (optional)</span>
            <input value={form.person} onChange={update('person')} />
          </label>

          <label className="st-field st-field-wide">
            <span>Note</span>
            <input value={form.note} onChange={update('note')} />
          </label>

          <label className="st-field">
            <span>Recorded by (name / role)</span>
            <input value={form.recorded_by_name_role} onChange={update('recorded_by_name_role')} />
          </label>
        </div>

        <div className="st-movement-form-actions">
          <button type="submit" className="st-btn st-btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save movement'}
          </button>
        </div>
      </form>
    </div>
  );
}
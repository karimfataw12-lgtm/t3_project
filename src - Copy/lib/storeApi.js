import { supabase } from './supabase';

export const MOVEMENT_TYPES = [
  { value: 'received', label: 'Received' },
  { value: 'issued', label: 'Issued' },
  { value: 'returned', label: 'Returned' },
  { value: 'damaged', label: 'Damaged' },
  { value: 'adjusted', label: 'Adjusted' },
];

export function qtyDelta(type, qty) {
  const n = Number(qty) || 0;
  if (type === 'received' || type === 'returned') return n;
  if (type === 'issued' || type === 'damaged') return -n;
  if (type === 'adjusted') return n;
  return 0;
}

export function itemTotal(item) {
  if (item.has_sizes) {
    return (item.store_item_variants || []).reduce(
      (sum, v) => sum + (Number(v.quantity) || 0),
      0
    );
  }
  return Number(item.quantity) || 0;
}

export function itemStatus(item) {
  const total = itemTotal(item);
  const min = Number(item.min_level) || 0;
  if (total <= 0) return 'out';
  if (total <= min) return 'low';
  return 'in';
}

export async function fetchStoreItemsWithVariants() {
  const { data, error } = await supabase
    .from('store_items')
    .select('*, store_item_variants(*)')
    .order('description', { ascending: true });
  if (error) throw error;
  return (data || []).map((item) => ({
    ...item,
    has_sizes: !!item.has_sizes,
    store_item_variants: (item.store_item_variants || []).sort((a, b) =>
      String(a.size || '').localeCompare(String(b.size || ''), undefined, { numeric: true })
    ),
  }));
}

export async function applyMovementToStock(movement) {
  if (movement.variant_id) {
    const { data: variant, error } = await supabase
      .from('store_item_variants')
      .select('quantity')
      .eq('id', movement.variant_id)
      .single();
    if (error) throw error;

    const delta = qtyDelta(movement.type, movement.qty);
    const nextQty = (Number(variant.quantity) || 0) + delta;

    const { error: updateError } = await supabase
      .from('store_item_variants')
      .update({ quantity: nextQty, updated_at: new Date().toISOString() })
      .eq('id', movement.variant_id);
    if (updateError) throw updateError;
    return;
  }

  if (movement.item_id) {
    const { data: item, error } = await supabase
      .from('store_items')
      .select('quantity')
      .eq('id', movement.item_id)
      .single();
    if (error) throw error;

    const delta = qtyDelta(movement.type, movement.qty);
    const nextQty = (Number(item.quantity) || 0) + delta;

    const { error: updateError } = await supabase
      .from('store_items')
      .update({ quantity: nextQty, updated_at: new Date().toISOString() })
      .eq('id', movement.item_id);
    if (updateError) throw updateError;
  }
}

export async function reverseMovementFromStock(movement) {
  if (movement.variant_id) {
    const { data: variant, error } = await supabase
      .from('store_item_variants')
      .select('quantity')
      .eq('id', movement.variant_id)
      .single();
    if (error) throw error;

    const delta = qtyDelta(movement.type, movement.qty);
    const nextQty = (Number(variant.quantity) || 0) - delta;

    const { error: updateError } = await supabase
      .from('store_item_variants')
      .update({ quantity: nextQty, updated_at: new Date().toISOString() })
      .eq('id', movement.variant_id);
    if (updateError) throw updateError;
    return;
  }

  if (movement.item_id) {
    const { data: item, error } = await supabase
      .from('store_items')
      .select('quantity')
      .eq('id', movement.item_id)
      .single();
    if (error) throw error;

    const delta = qtyDelta(movement.type, movement.qty);
    const nextQty = (Number(item.quantity) || 0) - delta;

    const { error: updateError } = await supabase
      .from('store_items')
      .update({ quantity: nextQty, updated_at: new Date().toISOString() })
      .eq('id', movement.item_id);
    if (updateError) throw updateError;
  }
}
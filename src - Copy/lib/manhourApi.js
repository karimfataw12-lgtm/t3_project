import { supabase } from './supabase';

export async function ensureManhourSettings() {
  const { data, error } = await supabase
    .from('manhour_settings')
    .select('*')
    .limit(1);

  if (error) throw error;

  if (data && data.length) return data[0];

  const { data: created, error: insertError } = await supabase
    .from('manhour_settings')
    .insert([{ starting_safe_manhours: 0, last_lti_date: null }])
    .select()
    .single();

  if (insertError) throw insertError;
  return created;
}

export function daysSince(dateStr) {
  if (!dateStr) return null;
  const then = new Date(`${dateStr}T00:00:00`);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = startOfToday - then;
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return days < 0 ? 0 : days;
}

export function computeSummary(entries, settings) {
  const total = entries.reduce((sum, e) => sum + (Number(e.total_manhours) || 0), 0);

  const lastLti = settings?.last_lti_date || null;
  const starting = Number(settings?.starting_safe_manhours) || 0;

  const sinceLti = lastLti
    ? entries.filter((e) => e.date && e.date > lastLti)
    : entries;

  const safeSum = sinceLti.reduce((sum, e) => sum + (Number(e.total_manhours) || 0), 0);
  const safe = starting + safeSum;

  return {
    total,
    safe,
    daysSinceLti: daysSince(lastLti),
    lastLti,
  };
}
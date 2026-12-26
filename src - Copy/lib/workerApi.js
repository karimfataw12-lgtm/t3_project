import { supabase } from './supabase';

export async function nextWorkerCode() {
  const { data, error } = await supabase
    .from('workers')
    .select('worker_code')
    .not('worker_code', 'is', null)
    .order('worker_code', { ascending: false })
    .limit(1);

  if (error) throw error;

  const last = data?.[0]?.worker_code || '';
  const match = last.match(/^W-(\d+)$/);
  const nextNum = match ? Number(match[1]) + 1 : 1;
  return `W-${String(nextNum).padStart(3, '0')}`;
}
import { supabase } from '../../lib/supabase';
import { deleteEvidenceByUrl } from '../../lib/storage';

// removes the action first, then its evidence files
export default async function deleteCapa(id) {
  const { data, error } = await supabase.from('capa_actions').delete().eq('id', id).select('attachments').single();
  if (error) throw error;
  await Promise.all((data.attachments || []).map((url) => deleteEvidenceByUrl(url)));
}

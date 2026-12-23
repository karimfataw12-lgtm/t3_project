import { supabase } from './supabase';

export async function uploadSignature(blob, folder = 'signatures') {
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.png`;

  const { error } = await supabase.storage
    .from('signatures')
    .upload(path, blob, { contentType: 'image/png', upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from('signatures').getPublicUrl(path);
  return data.publicUrl;
}

export async function deleteSignatureByUrl(url) {
  if (!url) return;

  // public URL format:
  // https://<project>.supabase.co/storage/v1/object/public/signatures/<path>
  const marker = '/object/public/signatures/';
  const index = url.indexOf(marker);
  if (index === -1) return;

  const path = decodeURIComponent(url.slice(index + marker.length));
  if (!path) return;

  await supabase.storage.from('signatures').remove([path]);
}
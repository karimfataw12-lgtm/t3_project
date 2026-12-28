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

  const marker = '/object/public/signatures/';
  const index = url.indexOf(marker);
  if (index === -1) return;

  const path = decodeURIComponent(url.slice(index + marker.length));
  if (!path) return;

  await supabase.storage.from('signatures').remove([path]);
}

// shrinks phone photos before upload; keeps the original if it can't
async function shrink(file) {
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((done) => canvas.toBlob(done, 'image/jpeg', 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}

export async function uploadEvidence(original, folder = 'evidence') {
  // logos keep their format, so transparency isn't lost
  const file = folder === 'logos' ? original : await shrink(original);
  const ext = file.name.split('.').pop();
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const { error } = await supabase.storage
    .from('evidence')
    .upload(path, file, { upsert: false });

  if (error) throw error;

  const { data } = supabase.storage.from('evidence').getPublicUrl(path);
  return data.publicUrl;
}

export async function deleteEvidenceByUrl(url) {
  if (!url) return;
  const marker = '/object/public/evidence/';
  const index = url.indexOf(marker);
  if (index === -1) return;

  const path = decodeURIComponent(url.slice(index + marker.length));
  if (!path) return;

  await supabase.storage.from('evidence').remove([path]);
}
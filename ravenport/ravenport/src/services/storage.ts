import { supabase, isSupabaseConfigured } from '../lib/supabase';

const BUCKET = 'listing-images';

/**
 * Upload one or more listing images.
 * Returns public URLs.
 *
 * Prerequisites in Supabase:
 * 1. Storage → New bucket → name: listing-images → Public: ON
 * 2. Policies (or use the SQL in 005_storage.sql)
 */
export async function uploadListingImages(
  userId: string,
  files: FileList | File[]
): Promise<string[]> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase not configured');
  }

  const list = Array.from(files).slice(0, 6); // max 6 images
  const urls: string[] = [];

  for (const file of list) {
    if (!file.type.startsWith('image/')) continue;
    if (file.size > 5 * 1024 * 1024) {
      throw new Error(`${file.name} is larger than 5MB`);
    }

    const ext = file.name.split('.').pop() || 'jpg';
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

    if (error) throw error;

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    urls.push(data.publicUrl);
  }

  return urls;
}

/** Attach uploaded image URLs to a listing row */
export async function attachListingImages(listingId: string, urls: string[]) {
  if (!isSupabaseConfigured || !supabase || urls.length === 0) return;

  const rows = urls.map((storage_url, sort_order) => ({
    listing_id: listingId,
    storage_url,
    document_type: 'photo',
    sort_order,
  }));

  const { error } = await supabase.from('listing_images').insert(rows);
  if (error) throw error;
}

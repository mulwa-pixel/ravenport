import { supabase, isSupabaseConfigured } from '../lib/supabase';

const LISTING_BUCKET = 'listing-images';
const EVIDENCE_BUCKET = 'dispute-evidence';
const KYC_BUCKET = 'kyc-documents';

async function uploadToBucket(
  bucket: string,
  userId: string,
  files: FileList | File[],
  maxFiles = 6,
  maxMb = 5
): Promise<string[]> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase not configured');
  }

  const list = Array.from(files).slice(0, maxFiles);
  const urls: string[] = [];

  for (const file of list) {
    if (bucket === LISTING_BUCKET && !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) {
      throw new Error(`${file.name} must be a JPG, PNG, WebP or AVIF image.`);
    }
    if (file.size <= 0 || file.size > maxMb * 1024 * 1024) {
      throw new Error(`${file.name} is larger than ${maxMb}MB`);
    }
    const ext = file.name.split('.').pop() || 'bin';
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage.from(bucket).upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type || 'application/octet-stream',
    });
    if (error) throw error;

    const { data } = supabase.storage.from(bucket).getPublicUrl(path);
    urls.push(data.publicUrl);
  }
  return urls;
}

export async function uploadListingImages(
  userId: string,
  files: FileList | File[]
): Promise<string[]> {
  return uploadToBucket(LISTING_BUCKET, userId, files, 6, 5);
}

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

export async function uploadDisputeEvidence(
  userId: string,
  files: FileList | File[]
): Promise<string[]> {
  return uploadToBucket(EVIDENCE_BUCKET, userId, files, 8, 10);
}

export async function uploadKycDocument(
  userId: string,
  file: File
): Promise<string> {
  const urls = await uploadToBucket(KYC_BUCKET, userId, [file], 1, 8);
  return urls[0];
}

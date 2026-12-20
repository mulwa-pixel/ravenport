import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, X, Loader2 } from 'lucide-react';
import { uploadListingImages } from '../services/storage';

interface Props {
  userId: string | undefined;
  onUploaded: (urls: string[]) => void;
}

type UploadItem = { preview: string; url: string };

export default function ListingImageUpload({ userId, onUploaded }: Props) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => {
    itemsRef.current.forEach((item) => URL.revokeObjectURL(item.preview));
  }, []);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (!selected.length) return;
    if (!userId) {
      setError('Sign in to upload listing photos.');
      return;
    }

    const remaining = 6 - items.length;
    const files = selected.slice(0, remaining);
    if (files.length === 0) {
      setError('You can upload a maximum of 6 photos.');
      return;
    }
    const invalid = files.find((file) =>
      !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) ||
      file.size <= 0 || file.size > 5 * 1024 * 1024
    );
    if (invalid) {
      setError(`${invalid.name} must be a JPG, PNG, WebP or AVIF image under 5MB.`);
      return;
    }

    setError(null);
    setLoading(true);
    const previews = files.map((file) => URL.createObjectURL(file));
    try {
      const uploaded = await uploadListingImages(userId, files);
      const next = [...items, ...uploaded.map((url, index) => ({ preview: previews[index], url }))];
      setItems(next);
      onUploaded(next.map((item) => item.url));
    } catch (err) {
      previews.forEach((preview) => URL.revokeObjectURL(preview));
      setError(err instanceof Error ? err.message : 'Photo upload failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const removeAt = (index: number) => {
    const removed = items[index];
    if (removed) URL.revokeObjectURL(removed.preview);
    const next = items.filter((_, itemIndex) => itemIndex !== index);
    setItems(next);
    onUploaded(next.map((item) => item.url));
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-slate-700">Photos (up to 6, JPG/PNG/WebP/AVIF, 5MB each)</label>
      <div className="flex flex-wrap gap-2">
        {items.map((item, index) => (
          <div key={item.url} className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200">
            <img src={item.preview} alt={`Listing photo ${index + 1}`} className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => removeAt(index)}
              aria-label={`Remove photo ${index + 1}`}
              className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
        {items.length < 6 && (
          <label className="w-20 h-20 rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center cursor-pointer hover:border-emerald-500 text-slate-400">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
            <span className="text-[10px] mt-1">Add</span>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="hidden" onChange={handleFiles} disabled={loading || !userId} />
          </label>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

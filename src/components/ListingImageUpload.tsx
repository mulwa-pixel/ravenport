import React, { useState } from 'react';
import { ImagePlus, X, Loader2 } from 'lucide-react';
import { uploadListingImages } from '../services/storage';

interface Props {
  userId: string | undefined;
  onUploaded: (urls: string[]) => void;
}

export default function ListingImageUpload({ userId, onUploaded }: Props) {
  const [previews, setPreviews] = useState<string[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length || !userId) {
      setError(!userId ? 'Sign in to upload images' : null);
      return;
    }

    setError(null);
    setLoading(true);

    // local previews
    const local = Array.from(files as FileList).map((f) => URL.createObjectURL(f));
    setPreviews((p) => [...p, ...local].slice(0, 6));

    try {
      const uploaded = await uploadListingImages(userId, files);
      const next = [...urls, ...uploaded].slice(0, 6);
      setUrls(next);
      onUploaded(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const removeAt = (idx: number) => {
    const nextUrls = urls.filter((_, i) => i !== idx);
    const nextPrev = previews.filter((_, i) => i !== idx);
    setUrls(nextUrls);
    setPreviews(nextPrev);
    onUploaded(nextUrls);
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold text-slate-700">Photos (max 6, 5MB each)</label>
      <div className="flex flex-wrap gap-2">
        {previews.map((src, i) => (
          <div key={i} className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200">
            <img src={src} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={() => removeAt(i)}
              className="absolute top-0.5 right-0.5 bg-black/60 text-white rounded-full p-0.5"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
        {previews.length < 6 && (
          <label className="w-20 h-20 rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center cursor-pointer hover:border-emerald-500 text-slate-400">
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
            <span className="text-[10px] mt-1">Add</span>
            <input type="file" accept="image/*" multiple className="hidden" onChange={handleFiles} disabled={loading || !userId} />
          </label>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

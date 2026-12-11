import { useRef, useState } from 'react';
import { CheckCircle2, ImagePlus, Link2, RotateCcw, Upload } from 'lucide-react';
import { SmartImage } from './SmartImage';
import { APP_IMAGES } from '../assets/images';

export const STUDIO_PRESET_IMAGES = [
  {
    label: 'Belgian Truffle',
    url: APP_IMAGES.cakeBelgianTruffle,
  },
  {
    label: 'Red Velvet',
    url: APP_IMAGES.cakeRedVelvet,
  },
  {
    label: 'Black Forest',
    url: APP_IMAGES.cakeBlackForest,
  },
  {
    label: 'Mango Cream',
    url: APP_IMAGES.cakeFreshMango,
  },
  {
    label: 'Pastries Trio',
    url: APP_IMAGES.pastryAssortedSlices,
  },
  {
    label: 'Donuts & Croissant',
    url: APP_IMAGES.bakeryCroissantsDonuts,
  },
  {
    label: 'Cupcake Box',
    url: APP_IMAGES.cupcakesGourmetBox,
  },
  {
    label: 'Walnut Brownies',
    url: APP_IMAGES.browniesFudgeWalnut,
  },
  {
    label: 'Praline Box',
    url: APP_IMAGES.chocolatesPralineHamper,
  },
  {
    label: 'Party Caps',
    url: APP_IMAGES.partyBirthdayCapsHats,
  },
  {
    label: 'Candles & Sparklers',
    url: APP_IMAGES.partyCandlesSparklers,
  },
  {
    label: 'Decor Banner Kit',
    url: APP_IMAGES.partyDecorBalloonsBanner,
  },
];

interface ImageUploadFieldProps {
  value: string;
  onChange: (nextUrl: string) => void;
  compact?: boolean;
}

export function ImageUploadField({
  value,
  onChange,
  compact = false,
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const processFile = (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith('image/')) {
      setErrorMsg('Please select a valid JPG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg('Image size must be under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
        setUploadedFileName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleApplyUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    onChange(trimmed);
    setUploadedFileName('External URL');
    setUrlInput('');
    setErrorMsg(null);
  };

  const isCustomUpload = value.startsWith('data:') || Boolean(uploadedFileName);

  return (
    <div className="space-y-2.5 text-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[var(--t-text-secondary)]">
          Product Image Upload (Local File, Drag & Drop, or Studio Preset)
        </span>
        {isCustomUpload && (
          <button
            type="button"
            onClick={() => {
              onChange(STUDIO_PRESET_IMAGES[0].url);
              setUploadedFileName(null);
            }}
            className="inline-flex items-center gap-1 text-[11px] text-[var(--t-muted)] hover:text-[var(--t-primary)] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset Preset</span>
          </button>
        )}
      </div>

      {/* Upload Dropzone + Live Thumbnail Preview */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-3 flex items-center gap-3 transition-colors ${
          dragging
            ? 'border-[var(--t-primary)] bg-[var(--t-primary-soft)]'
            : 'border-[var(--t-border)] bg-[var(--t-bg)]'
        }`}
      >
        <div
          className={`${
            compact ? 'w-14 h-14' : 'w-16 h-16'
          } rounded-lg overflow-hidden border border-[var(--t-border)] bg-[var(--t-subtle)] shrink-0`}
        >
          <SmartImage
            src={value}
            alt="Product preview"
            fallbackType="product"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          {uploadedFileName ? (
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 truncate max-w-full">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Uploaded: {uploadedFileName}</span>
            </div>
          ) : (
            <div className="text-[11px] font-medium text-[var(--t-text)]">
              Drag & drop photo here, or browse device
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[var(--t-primary)] text-[var(--t-primary-text)] text-[11px] font-semibold cursor-pointer"
            >
              <Upload className="w-3 h-3" />
              <span>{uploadedFileName ? 'Replace Photo' : 'Choose Image File'}</span>
            </button>
            <span className="text-[10px] text-[var(--t-muted)]">JPG, PNG, WebP (max 4MB)</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
      </div>

      {errorMsg && <div className="text-[11px] text-rose-600 font-medium">{errorMsg}</div>}

      {/* Image URL Paste Input */}
      <div className="flex gap-1.5">
        <div className="relative flex-1">
          <Link2 className="w-3.5 h-3.5 text-[var(--t-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Or paste image URL (https://...)"
            className="w-full pl-8 pr-2.5 py-1.5 text-[11px] rounded-lg border border-[var(--t-border)] bg-[var(--t-bg)] text-[var(--t-text)]"
          />
        </div>
        <button
          type="button"
          onClick={handleApplyUrl}
          className="px-2.5 py-1.5 rounded-lg border border-[var(--t-border)] bg-[var(--t-card)] text-[11px] font-medium text-[var(--t-text)] hover:bg-[var(--t-subtle)] cursor-pointer shrink-0 inline-flex items-center gap-1"
        >
          <ImagePlus className="w-3 h-3" />
          <span>Use URL</span>
        </button>
      </div>

      {/* Quick Studio Gallery */}
      <div className={`grid ${compact ? 'grid-cols-6' : 'grid-cols-6 sm:grid-cols-12'} gap-1.5`}>
        {STUDIO_PRESET_IMAGES.map((preset) => (
          <button
            key={preset.url}
            type="button"
            onClick={() => {
              onChange(preset.url);
              setUploadedFileName(null);
              setErrorMsg(null);
            }}
            className={`aspect-square rounded-lg overflow-hidden border-2 cursor-pointer ${
              value === preset.url ? 'border-[var(--t-primary)]' : 'border-[var(--t-border)]'
            }`}
            title={preset.label}
          >
            <SmartImage
              src={preset.url}
              alt={preset.label}
              fallbackType="product"
              className="w-full h-full object-cover"
            />
          </button>
        ))}
      </div>
    </div>
  );
}

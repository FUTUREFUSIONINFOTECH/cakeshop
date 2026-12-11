import { useRef, useState } from 'react';
import { CheckCircle2, ImagePlus, Link2, RotateCcw, Upload } from 'lucide-react';
import { SmartImage } from './SmartImage';

export const STUDIO_PRESET_IMAGES = [
  {
    label: 'Belgian Truffle',
    url: '/src/assets/images/cake_belgian_truffle_1796808873786.jpg',
  },
  {
    label: 'Red Velvet',
    url: '/src/assets/images/cake_red_velvet_1796808875584.jpg',
  },
  {
    label: 'Black Forest',
    url: '/src/assets/images/cake_black_forest_1796812298054.jpg',
  },
  {
    label: 'Mango Cream',
    url: '/src/assets/images/cake_fresh_mango_1796812301401.jpg',
  },
  {
    label: 'Pastries Trio',
    url: '/src/assets/images/pastry_assorted_slices_1796819446279.jpg',
  },
  {
    label: 'Donuts & Croissant',
    url: '/src/assets/images/bakery_croissants_donuts_1796819448161.jpg',
  },
  {
    label: 'Cupcake Box',
    url: '/src/assets/images/cupcakes_gourmet_box_1796812297606.jpg',
  },
  {
    label: 'Walnut Brownies',
    url: '/src/assets/images/brownies_fudge_walnut_1796812299009.jpg',
  },
  {
    label: 'Praline Box',
    url: '/src/assets/images/chocolates_praline_hamper_1796812298138.jpg',
  },
  {
    label: 'Party Caps',
    url: '/src/assets/images/party_birthday_caps_hats_1796819446736.jpg',
  },
  {
    label: 'Candles & Sparklers',
    url: '/src/assets/images/party_candles_sparklers_1796819446214.jpg',
  },
  {
    label: 'Decor Banner Kit',
    url: '/src/assets/images/party_decor_balloons_banner_1796819448902.jpg',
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

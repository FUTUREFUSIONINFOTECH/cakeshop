import { useEffect, useState } from 'react';
import { CakeSlice, User } from 'lucide-react';
import { resolveAssetUrl } from '../assets/images';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackType?: 'avatar' | 'product' | 'banner';
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackType = 'product',
}: SmartImageProps) {
  const resolvedSrc = resolveAssetUrl(src);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [resolvedSrc]);

  if (!resolvedSrc || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-[var(--t-subtle)] text-[var(--t-muted)] border border-[var(--t-border)] ${className}`}
      >
        {fallbackType === 'avatar' ? (
          <User className="w-5 h-5 text-[var(--t-muted)]" strokeWidth={1.75} />
        ) : (
          <CakeSlice className="w-5 h-5 text-[var(--t-muted)]" strokeWidth={1.75} />
        )}
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

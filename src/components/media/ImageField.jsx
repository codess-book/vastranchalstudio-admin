import { ImagePlus, MapPin, RefreshCw, Ruler, Trash2, TriangleAlert } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { StoredImage } from '@/components/media/StoredImage';
import { Spinner } from '@/components/ui/Spinner';
import { PHOTO_RULES } from '@/config/catalog';
import { uploadImage } from '@/features/media/mediaApi';
import { photoWarnings } from '@/features/media/photoChecks';
import { cn } from '@/utils/cn';

/**
 * One photo for a spot on the website (a category cover, a banner, a look).
 * Always says where it shows and the best size, warns about the wrong shape,
 * and asks for a short description for people who can't see it.
 *
 * value: { url, publicId, alt, width, height } | null
 * purpose: the Cloudinary folder it goes to (categories, banners, reels,
 *   lookbook, pages); it also decides who may upload.
 * rules: { ratio, minWidth } for the warnings; size: "1200 × 1500" for people.
 * preview: optional render function showing the photo as the website will.
 */
export function ImageField({
  label,
  value,
  onChange,
  where,
  size,
  rules,
  error,
  preview,
  purpose = 'pages',
  className,
}) {
  const { t } = useTranslation();
  const inputId = useId();
  const altId = useId();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const warnings = value ? photoWarnings(value, rules) : [];

  const upload = async (file) => {
    if (!file) return;
    if (!PHOTO_RULES.types.includes(file.type)) {
      toast.error(t('upload.wrongType', { name: file.name }));
      return;
    }
    if (file.size > PHOTO_RULES.maxMb * 1024 * 1024) {
      toast.error(t('upload.tooBig', { name: file.name, max: PHOTO_RULES.maxMb }));
      return;
    }
    setBusy(true);
    try {
      const photo = await uploadImage(file, { purpose });
      onChange({ ...photo, alt: value?.alt ?? '' });
    } catch {
      toast.error(t('upload.failed', { name: file.name }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn('space-y-3', className)}>
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        {where && (
          <p className="mt-1 flex gap-1.5 text-xs text-muted">
            <MapPin className="mt-px size-3.5 shrink-0 text-gold-dark" /> {where}
          </p>
        )}
        {size && (
          <p className="mt-0.5 flex gap-1.5 text-xs text-muted">
            <Ruler className="mt-px size-3.5 shrink-0 text-gold-dark" />{' '}
            {t('upload.bestSize', { size })}
          </p>
        )}
      </div>

      <input
        ref={fileRef}
        id={inputId}
        type="file"
        accept={PHOTO_RULES.types.join(',')}
        className="sr-only"
        onChange={(e) => {
          upload(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {value ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="shrink-0">
            {preview ? (
              preview(value)
            ) : (
              <StoredImage
                src={value.url}
                width={240}
                alt=""
                className="h-40 w-auto max-w-full bg-cream-dark object-cover"
              />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap gap-2">
              <label
                htmlFor={inputId}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-line bg-white px-3 text-xs font-medium tracking-[0.1em] text-ink uppercase hover:border-ink"
              >
                {busy ? <Spinner className="size-3.5" /> : <RefreshCw className="size-3.5" />}
                {t('upload.replace')}
              </label>
              <button
                type="button"
                onClick={() => onChange(null)}
                className="inline-flex h-9 items-center gap-1.5 px-3 text-xs text-danger hover:underline"
              >
                <Trash2 className="size-3.5" /> {t('actions.remove')}
              </button>
            </div>
            <div>
              <label htmlFor={altId} className="text-xs font-medium text-ink">
                {t('upload.alt')}
              </label>
              <input
                id={altId}
                value={value.alt ?? ''}
                onChange={(e) => onChange({ ...value, alt: e.target.value })}
                placeholder={t('upload.altPlaceholder')}
                maxLength={140}
                className="mt-1 h-10 w-full border border-line bg-white px-3 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-ink"
              />
              <p className="mt-1 text-xs text-muted">{t('upload.altHelp')}</p>
            </div>
            {warnings.map((w) => (
              <p key={w} className="flex gap-1.5 text-xs text-warning">
                <TriangleAlert className="mt-px size-3.5 shrink-0" /> {w}
              </p>
            ))}
          </div>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            upload(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed px-6 py-8 text-center transition-colors',
            dragging ? 'border-gold bg-gold-light/30' : 'border-line bg-cream/40 hover:border-gold',
            error && 'border-danger',
          )}
        >
          {busy ? (
            <Spinner className="size-6 text-gold-dark" />
          ) : (
            <ImagePlus className="size-6 text-gold-dark" />
          )}
          <span className="text-sm text-ink">
            {busy ? t('upload.uploading') : t('upload.choose')}
          </span>
          <span className="text-xs text-muted">
            {t('upload.types', { max: PHOTO_RULES.maxMb })}
          </span>
        </label>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

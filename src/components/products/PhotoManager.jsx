import { ArrowLeft, ArrowRight, ImagePlus, Star, TriangleAlert, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { StoredImage } from '@/components/media/StoredImage';
import { Spinner } from '@/components/ui/Spinner';
import { PHOTO_RULES } from '@/config/catalog';
import { uploadImage } from '@/features/media/mediaApi';
import { photoWarnings } from '@/features/media/photoChecks';
import { cn } from '@/utils/cn';

const ROLE = ['main', 'hover'];

/**
 * Product photos: upload, reorder (drag, or the arrow buttons), pick the
 * main one, remove. value: [{ url, alt, width?, height? }]
 */
export function PhotoManager({ value, onChange, error }) {
  const { t } = useTranslation('products');
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(0);
  const [dragFrom, setDragFrom] = useState(null);
  const [dropActive, setDropActive] = useState(false);
  const room = PHOTO_RULES.max - value.length - uploading;

  const move = (from, to) => {
    if (to < 0 || to >= value.length || from === to) return;
    const next = [...value];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    onChange(next);
  };

  const addFiles = async (fileList) => {
    const files = [...fileList];
    if (files.length > room) {
      toast.error(t('photos.room', { count: room, max: PHOTO_RULES.max }));
    }
    const accepted = files.slice(0, Math.max(room, 0)).filter((file) => {
      if (!PHOTO_RULES.types.includes(file.type)) {
        toast.error(t('common:upload.wrongType', { name: file.name }));
        return false;
      }
      if (file.size > PHOTO_RULES.maxMb * 1024 * 1024) {
        toast.error(t('common:upload.tooBig', { name: file.name, max: PHOTO_RULES.maxMb }));
        return false;
      }
      return true;
    });
    if (accepted.length === 0) return;

    setUploading((n) => n + accepted.length);
    const added = [];
    for (const file of accepted) {
      try {
        const photo = await uploadImage(file, { purpose: 'products' });
        added.push({ ...photo, alt: '' });
      } catch {
        toast.error(t('common:upload.failed', { name: file.name }));
      } finally {
        setUploading((n) => n - 1);
      }
    }
    // Read the latest list through the callback, as other photos may have landed meanwhile.
    onChange((current) => [...current, ...added]);
  };

  return (
    <div>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-3">
        {value.map((image, i) => {
          const warnings = photoWarnings(image);
          return (
            <li
              key={image.url}
              draggable
              onDragStart={() => setDragFrom(i)}
              onDragEnd={() => setDragFrom(null)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (dragFrom !== null) move(dragFrom, i);
                setDragFrom(null);
              }}
              className={cn(
                'group relative cursor-grab border bg-white active:cursor-grabbing',
                i === 0 ? 'border-gold ring-1 ring-gold' : 'border-line',
                dragFrom === i && 'opacity-40',
              )}
            >
              <StoredImage
                src={image.url}
                width={180}
                className="aspect-[3/4] w-full object-cover object-top"
              />

              <span
                className={cn(
                  'absolute top-2 left-2 px-2 py-1 text-[0.6875rem] font-medium',
                  i === 0 ? 'bg-gold text-white' : 'bg-white/90 text-ink',
                )}
              >
                {ROLE[i] ? t(`photos.${ROLE[i]}`) : t('photos.nth', { n: i + 1 })}
              </span>

              <button
                type="button"
                onClick={() => onChange(value.filter((_, n) => n !== i))}
                aria-label={t('photos.remove', { n: i + 1 })}
                className="absolute top-2 right-2 grid size-8 place-items-center rounded-full bg-white/95 text-ink shadow-soft hover:bg-danger hover:text-white"
              >
                <X className="size-4" />
              </button>

              {warnings.length > 0 && (
                <p className="flex gap-1.5 border-t border-warning/30 bg-warning/10 px-2 py-1.5 text-[0.6875rem] leading-snug text-warning">
                  <TriangleAlert className="mt-px size-3.5 shrink-0" />
                  <span>{warnings[0]}</span>
                </p>
              )}

              <div className="flex items-center justify-between border-t border-line px-1 py-1">
                <button
                  type="button"
                  onClick={() => move(i, i - 1)}
                  disabled={i === 0}
                  aria-label={t('photos.earlier', { n: i + 1 })}
                  className="grid size-8 place-items-center text-muted hover:text-ink disabled:opacity-30"
                >
                  <ArrowLeft className="size-4" />
                </button>
                {i === 0 ? (
                  <span className="text-[0.6875rem] text-gold-dark">{t('photos.first')}</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => move(i, 0)}
                    className="inline-flex items-center gap-1 px-1.5 text-[0.6875rem] text-muted hover:text-gold-dark"
                  >
                    <Star className="size-3.5" /> {t('photos.makeMain')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => move(i, i + 1)}
                  disabled={i === value.length - 1}
                  aria-label={t('photos.later', { n: i + 1 })}
                  className="grid size-8 place-items-center text-muted hover:text-ink disabled:opacity-30"
                >
                  <ArrowRight className="size-4" />
                </button>
              </div>
            </li>
          );
        })}

        {Array.from({ length: uploading }, (_, i) => (
          <li
            key={`up-${i}`}
            className="grid aspect-[3/4] place-items-center border border-dashed border-gold bg-cream/60"
          >
            <span className="flex flex-col items-center gap-2 text-xs text-muted">
              <Spinner className="size-5 text-gold" /> {t('common:upload.uploading')}
            </span>
          </li>
        ))}

        {room > 0 && (
          <li>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes('Files')) {
                  e.preventDefault();
                  setDropActive(true);
                }
              }}
              onDragLeave={() => setDropActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDropActive(false);
                if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
              }}
              className={cn(
                'flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 border-2 border-dashed px-3 text-center transition-colors',
                dropActive
                  ? 'border-gold bg-gold-light/40'
                  : error
                    ? 'border-danger/60 bg-danger/5'
                    : 'border-line bg-cream/40 hover:border-gold hover:bg-cream',
              )}
            >
              <ImagePlus className="size-7 text-gold-dark" />
              <span className="text-sm font-medium text-ink">{t('photos.add')}</span>
              <span className="text-xs text-muted">{t('photos.drop')}</span>
            </button>
          </li>
        )}
      </ul>

      <input
        ref={inputRef}
        type="file"
        accept={PHOTO_RULES.types.join(',')}
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files.length) addFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {error && (
        <p role="alert" className="mt-3 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

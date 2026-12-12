import { Clapperboard, MapPin, RefreshCw, Ruler, Trash2, TriangleAlert } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { StoredVideo } from '@/components/media/StoredVideo';
import { Spinner } from '@/components/ui/Spinner';
import { inspectVideo, uploadVideo } from '@/features/media/mediaApi';
import { VIDEO_RULES, videoWarnings } from '@/features/reels/reelsApi';
import { cn } from '@/utils/cn';
import { formatDuration } from '@/utils/format';

const formatMb = (bytes) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** "about 40 seconds left" from how fast the first part went. */
function timeLeft({ done, startedAt }) {
  if (done < 0.05) return 'working out the time left…';
  const seconds = ((Date.now() - startedAt) / 1000) * ((1 - done) / done);
  if (seconds < 10) return 'a few seconds left';
  if (seconds < 90) return `about ${Math.ceil(seconds / 10) * 10} seconds left`;
  return `about ${Math.round(seconds / 60)} minutes left`;
}

/** The bar and words shown while a video uploads. */
function UploadProgress({ progress, file }) {
  const percent = Math.round(progress.done * 100);
  return (
    <span className="block w-full max-w-sm space-y-1.5" role="status">
      <span className="flex justify-between text-xs text-ink">
        <span>
          Uploading {formatMb(file.size * progress.done)} of {formatMb(file.size)}
        </span>
        <span className="font-medium">{percent}%</span>
      </span>
      <span className="block h-1.5 overflow-hidden bg-line">
        <span
          className="block h-full bg-gold transition-[width] duration-300"
          style={{ width: `${percent}%` }}
        />
      </span>
      <span className="block text-xs text-muted">{timeLeft(progress)}. Keep this page open.</span>
    </span>
  );
}

/**
 * One reel video: says where it shows and the best size, checks length and
 * file size before uploading, and warns about the wrong shape.
 *
 * value: { video, poster } (either may be null); onChange gets the same.
 */
export function VideoField({ label, value, onChange, where, size, error }) {
  const inputId = useId();
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(false);
  // { done: 0..1, startedAt, file } while a video is on its way to Cloudinary.
  const [progress, setProgress] = useState(null);
  const [dragging, setDragging] = useState(false);
  const { video, poster } = value;
  const warnings = videoWarnings(video);

  const upload = async (file) => {
    if (!file) return;
    if (!VIDEO_RULES.types.includes(file.type)) {
      toast.error('Use an MP4 video (the kind Instagram and phones save).');
      return;
    }
    if (file.size > VIDEO_RULES.maxMb * 1024 * 1024) {
      toast.error(`That video is ${formatMb(file.size)}. Keep it under ${VIDEO_RULES.maxMb} MB.`);
      return;
    }
    setBusy(true);
    try {
      let info;
      try {
        info = await inspectVideo(file);
      } catch {
        toast.error(`“${file.name}” couldn’t be read. Try exporting it again as MP4.`);
        return;
      }
      // Checked before uploading, so a long video doesn't upload for nothing.
      if (info.duration > VIDEO_RULES.maxSeconds) {
        toast.error(
          `That video is ${formatDuration(info.duration)} long. Reels can be up to ${VIDEO_RULES.maxSeconds} seconds: trim it first.`,
        );
        return;
      }
      const startedAt = Date.now();
      setProgress({ done: 0, startedAt, file });
      const uploaded = await uploadVideo(file, info, {
        onProgress: (done) => setProgress({ done, startedAt, file }),
      });
      // The cover is a frame of this video: its shape is already checked above.
      onChange({ video: uploaded.video, poster: { ...uploaded.poster, alt: poster?.alt ?? '' } });
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        {where && (
          <p className="mt-1 flex gap-1.5 text-xs text-muted">
            <MapPin className="mt-px size-3.5 shrink-0 text-gold-dark" /> {where}
          </p>
        )}
        {size && (
          <p className="mt-0.5 flex gap-1.5 text-xs text-muted">
            <Ruler className="mt-px size-3.5 shrink-0 text-gold-dark" /> Best: {size}
          </p>
        )}
      </div>

      <input
        ref={fileRef}
        id={inputId}
        type="file"
        accept={VIDEO_RULES.types.join(',')}
        className="sr-only"
        disabled={busy}
        onChange={(e) => {
          upload(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {video ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <StoredVideo
            src={video.url}
            poster={poster?.url}
            controls
            muted
            playsInline
            preload="metadata"
            className="aspect-[9/16] w-40 shrink-0 bg-espresso object-cover"
          />
          <div className="min-w-0 flex-1 space-y-3">
            <dl className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <dt className="text-muted">Length</dt>
                <dd className="font-medium text-ink">{formatDuration(video.duration)}</dd>
              </div>
              <div>
                <dt className="text-muted">Size</dt>
                <dd className="font-medium text-ink">
                  {video.width} × {video.height}
                </dd>
              </div>
              <div>
                <dt className="text-muted">File</dt>
                <dd className="font-medium text-ink">{formatMb(video.size)}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2">
              <label
                htmlFor={inputId}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-line bg-white px-3 text-xs font-medium tracking-[0.1em] text-ink uppercase hover:border-ink"
              >
                {busy ? <Spinner className="size-3.5" /> : <RefreshCw className="size-3.5" />}
                Replace
              </label>
              <button
                type="button"
                onClick={() => onChange({ video: null, poster: null })}
                className="inline-flex h-9 items-center gap-1.5 px-3 text-xs text-danger hover:underline"
              >
                <Trash2 className="size-3.5" /> Remove
              </button>
            </div>
            {progress && <UploadProgress progress={progress} file={progress.file} />}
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
            'flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed px-6 py-10 text-center transition-colors',
            dragging ? 'border-gold bg-gold-light/30' : 'border-line bg-cream/40 hover:border-gold',
            error && 'border-danger',
          )}
        >
          {busy ? (
            <Spinner className="size-6 text-gold-dark" />
          ) : (
            <Clapperboard className="size-6 text-gold-dark" />
          )}
          {progress ? (
            <UploadProgress progress={progress} file={progress.file} />
          ) : (
            <>
              <span className="text-sm text-ink">
                {busy ? 'Reading the video…' : 'Click to choose a video, or drop it here'}
              </span>
              <span className="text-xs text-muted">
                MP4, up to {VIDEO_RULES.maxSeconds} seconds and {VIDEO_RULES.maxMb} MB. Smaller
                files upload faster: the video saved from Instagram is ideal.
              </span>
            </>
          )}
        </label>
      )}
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';

/**
 * Lightweight, GPU-friendly documentary video backdrop/frame:
 * - Lazy source mounting (only active & immediate-next chapter)
 * - Next-scene-only preloading (`preload="auto"` when active, `"metadata"` when immediate next)
 * - Fast 280ms opacity transition with zero continuous scroll-scrubbing (prevents mid-scroll frame drops)
 * - High-resolution poster fallback on video playback error or reduced motion
 */
export default function DocumentarySceneMedia({
  media,
  isActive = false,
  isNext = false,
  reducedMotion = false,
  className = '',
}) {
  const videoRef = useRef(null);
  const [videoFailed, setVideoFailed] = useState(false);

  useEffect(() => {
    setVideoFailed(false);
  }, [media?.id, media?.src]);

  const shouldMountVideo = Boolean(media?.src) && !reducedMotion && !videoFailed && (isActive || isNext);
  const preloadStrategy = isActive ? 'auto' : isNext ? 'metadata' : 'none';

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !shouldMountVideo) return;
    if (isActive) {
      const playPromise = videoEl.play?.();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {});
      }
    } else {
      videoEl.pause?.();
    }
  }, [isActive, shouldMountVideo]);

  if (!media) return null;

  return (
    <div
      data-testid={`scene-media-${media.id}`}
      className={`relative h-full w-full overflow-hidden bg-[#040914] ${className}`}
    >
      <div
        className={`h-full w-full transition-opacity duration-300 ease-out ${
          isActive ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <img
          src={media.poster}
          alt={media.title}
          loading={isActive || isNext ? 'eager' : 'lazy'}
          className="h-full w-full object-cover object-center"
        />

        {shouldMountVideo && (
          <video
            ref={videoRef}
            src={media.src}
            muted
            playsInline
            loop
            autoPlay
            preload={preloadStrategy}
            poster={media.poster}
            onError={() => setVideoFailed(true)}
            aria-hidden="true"
            data-preload={preloadStrategy}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        )}
      </div>

      {/* Deep-ocean atmospheric contrast gradient (zero costly CSS blur filters over video) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(4,9,20,0.92) 0%, rgba(4,9,20,0.72) 52%, rgba(4,9,20,0.42) 100%)',
        }}
      />

      {/* Quiet bottom media context & Wikimedia licence credit */}
      <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-[10px] tracking-wide text-[#A6BAD4] sm:left-8 sm:right-8">
        <span>{media.contextNote}</span>
        <span className="font-mono text-[#7E96B5]">
          {videoFailed || reducedMotion ? 'Poster fallback · ' : 'Video · '}
          {media.attribution} ({media.license})
        </span>
      </div>
    </div>
  );
}

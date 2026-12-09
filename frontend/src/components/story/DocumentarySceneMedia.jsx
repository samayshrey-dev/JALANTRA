import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
  gsap.registerPlugin(ScrollTrigger);
}

/**
 * Full-bleed documentary video scene with:
 * - Lazy source mounting (only mounted when chapter is active or immediate next)
 * - Next-scene-only preloading (`preload="auto"` when active, `"metadata"` for immediate next)
 * - Graceful high-resolution poster fallback on video playback error or reduced motion
 * - GPU-safe subtle scale drift on scroll via GSAP ScrollTrigger when reducedMotion is false
 */
export default function DocumentarySceneMedia({
  media,
  isActive = false,
  isNext = false,
  isDataRevealed = false,
  reducedMotion = false,
  className = '',
}) {
  const containerRef = useRef(null);
  const mediaLayerRef = useRef(null);
  const videoRef = useRef(null);
  const [videoFailed, setVideoFailed] = useState(false);

  // Reset error fallback cleanly when switching media
  useEffect(() => {
    setVideoFailed(false);
  }, [media?.id, media?.src]);

  const shouldMountVideo = Boolean(media?.src) && !reducedMotion && !videoFailed && (isActive || isNext);
  const preloadStrategy = isActive ? 'auto' : isNext ? 'metadata' : 'none';

  // Control playback cleanly as chapter enters/exits active state
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !shouldMountVideo) return;
    if (isActive) {
      const playPromise = videoEl.play?.();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay may be blocked by browser energy-saver mode; poster remains visible underneath
        });
      }
    } else {
      videoEl.pause?.();
    }
  }, [isActive, shouldMountVideo]);

  // Subtle GPU-only scale transition while scrolling through the chapter
  useEffect(() => {
    const rootEl = containerRef.current;
    const layerEl = mediaLayerRef.current;
    if (!rootEl || !layerEl || reducedMotion || typeof ScrollTrigger === 'undefined') {
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        layerEl,
        { scale: 1.07 },
        {
          scale: 1.0,
          ease: 'none',
          scrollTrigger: {
            trigger: rootEl,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.35,
          },
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  if (!media) return null;

  const layerOpacityClass = isDataRevealed
    ? 'opacity-20'
    : isActive
      ? reducedMotion
        ? 'opacity-100'
        : 'opacity-100 scale-100'
      : reducedMotion
        ? 'opacity-45'
        : 'opacity-0 scale-[1.06]';

  return (
    <div
      ref={containerRef}
      data-testid={`scene-media-${media.id}`}
      className={`relative h-full w-full overflow-hidden bg-[#040914] ${className}`}
    >
      <div
        ref={mediaLayerRef}
        className={`h-full w-full transition-all duration-700 ease-out will-change-transform ${layerOpacityClass}`}
      >
        {/* High-res bundled poster is always mounted underneath for instant first paint & zero flicker */}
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

      {/* Editorial deep-ocean atmospheric gradient scrim (ensures crisp minimal typography contrast) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDataRevealed
            ? 'linear-gradient(180deg, rgba(4,9,20,0.92) 0%, rgba(4,9,20,0.82) 50%, rgba(4,9,20,0.96) 100%)'
            : 'linear-gradient(180deg, rgba(4,9,20,0.68) 0%, rgba(4,9,20,0.34) 44%, rgba(4,9,20,0.92) 100%)',
        }}
      />

      {/* Restrained attribution & context notice pinned quietly at bottom edge */}
      <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-[10px] tracking-wide text-[#9BB0CC]/80 sm:left-8 sm:right-8">
        <span>{media.contextNote}</span>
        <span className="font-mono text-[#7E96B5]">
          {videoFailed || reducedMotion ? 'Poster fallback · ' : 'Video · '}
          {media.attribution} ({media.license})
        </span>
      </div>
    </div>
  );
}

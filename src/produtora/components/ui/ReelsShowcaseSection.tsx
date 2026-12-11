import { useEffect, useRef } from 'react';
import { Loader2, Maximize2, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { PORTFOLIO_CASES } from '../../data/portfolioData';
import {
  scrollToReelIndex,
  setIsAudioMuted,
  setModalCase,
  useExperienceSelector,
} from '../../hooks/useExperienceStore';

/**
 * Act 4: Scroll runway (460vh) driving the 3D Spiral Video Gallery in WebGL.
 * Uses a sticky HUD frame with open center space so each 3D video (16:9 or 9:16)
 * appears 1 by 1 front-and-center as the user scrolls down.
 */
export function ReelsShowcaseSection() {
  const activeReelIndex = useExperienceSelector((s) => s.activeReelIndex);
  const reelBuffering = useExperienceSelector((s) => s.reelBuffering);
  const isAudioMuted = useExperienceSelector((s) => s.isAudioMuted);
  const hoveredCaseId = useExperienceSelector((s) => s.hoveredCaseId);

  const currentCase =
    PORTFOLIO_CASES.find((c) => c.id === hoveredCaseId) ??
    PORTFOLIO_CASES[activeReelIndex] ??
    PORTFOLIO_CASES[0];

  const isCurrentLoading = Boolean(reelBuffering[currentCase.id]);
  const hasAudio = currentCase.hasAudio !== false;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const activeReelIndexRef = useRef(activeReelIndex);
  const currentCaseRef = useRef(currentCase);
  const wasSwipedRef = useRef(false);

  activeReelIndexRef.current = activeReelIndex;
  currentCaseRef.current = currentCase;

  useEffect(() => {
    const stageNode = stageRef.current;
    if (!stageNode) return;

    let isTouching = false;
    let isHorizontal: boolean | null = null;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let clearSwipeTimer: number | null = null;

    const onTouchStart = (e: TouchEvent) => {
      if (window.innerWidth >= 768 || e.touches.length !== 1) return;
      if (clearSwipeTimer !== null) {
        window.clearTimeout(clearSwipeTimer);
        clearSwipeTimer = null;
      }
      const t = e.touches[0];
      isTouching = true;
      isHorizontal = null;
      wasSwipedRef.current = false;
      startX = t.clientX;
      startY = t.clientY;
      lastX = t.clientX;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!isTouching || window.innerWidth >= 768 || e.touches.length !== 1) return;
      const t = e.touches[0];
      const totalDx = t.clientX - startX;
      const totalDy = t.clientY - startY;

      if (isHorizontal === null && (Math.abs(totalDx) > 10 || Math.abs(totalDy) > 10)) {
        isHorizontal = Math.abs(totalDx) > Math.abs(totalDy) * 1.15;
      }

      if (isHorizontal === false) {
        lastX = t.clientX;
        return;
      }

      if (isHorizontal === true) {
        if (e.cancelable) e.preventDefault();
        wasSwipedRef.current = true;
      }
      lastX = t.clientX;
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (!isTouching || window.innerWidth >= 768) {
        isTouching = false;
        isHorizontal = null;
        return;
      }

      const endTouch = e.changedTouches[0];
      const totalDx = endTouch ? endTouch.clientX - startX : lastX - startX;
      const totalDy = endTouch ? endTouch.clientY - startY : 0;

      if (isHorizontal === true && Math.abs(totalDx) >= 40) {
        scrollToReelIndex(
          totalDx < 0 ? activeReelIndexRef.current + 1 : activeReelIndexRef.current - 1
        );
      } else if (
        !wasSwipedRef.current &&
        isHorizontal === null &&
        Math.hypot(totalDx, totalDy) < 10
      ) {
        setModalCase(currentCaseRef.current);
      }

      isTouching = false;
      isHorizontal = null;
      if (wasSwipedRef.current) {
        clearSwipeTimer = window.setTimeout(() => {
          wasSwipedRef.current = false;
          clearSwipeTimer = null;
        }, 120);
      }
    };

    const onTouchCancel = () => {
      isTouching = false;
      isHorizontal = null;
    };

    stageNode.addEventListener('touchstart', onTouchStart, { passive: true });
    stageNode.addEventListener('touchmove', onTouchMove, { passive: false });
    stageNode.addEventListener('touchend', onTouchEnd, { passive: true });
    stageNode.addEventListener('touchcancel', onTouchCancel, { passive: true });

    return () => {
      if (clearSwipeTimer !== null) window.clearTimeout(clearSwipeTimer);
      stageNode.removeEventListener('touchstart', onTouchStart);
      stageNode.removeEventListener('touchmove', onTouchMove);
      stageNode.removeEventListener('touchend', onTouchEnd);
      stageNode.removeEventListener('touchcancel', onTouchCancel);
    };
  }, []);

  return (
    <section
      id="act-gallery"
      aria-label="Galeria em Espiral 3D de Reels"
      className="relative z-10 pointer-events-none"
      style={{ minHeight: `${Math.max(260, PORTFOLIO_CASES.length * 115)}vh` }}
    >
      <div className="sticky top-0 h-screen flex flex-col justify-between py-20 sm:py-24 px-4 sm:px-8 lg:px-16 pointer-events-none">
        {/* Top Compact Section Header */}
        <div className="max-w-7xl mx-auto w-full flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] sm:text-[11px] tracking-[0.22em] text-[#FF3852] uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>ATO 04 // PORTFÓLIO EM MOVIMENTO</span>
            </div>
            <h2 className="type-title mt-2 text-white">
              Filmes &amp; Produções
            </h2>
          </div>

          <div className="flex items-center gap-2 font-mono text-[11px]">
            {isCurrentLoading && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0E0D0C]/85 border border-[#FF0829]/45 text-[#F5F3F1] backdrop-blur-md">
                <Loader2 className="w-3.5 h-3.5 text-[#FF0829] animate-spin" />
                <span>CARREGANDO VÍDEO...</span>
              </span>
            )}
            <span className="hidden sm:inline-flex px-3 py-1.5 rounded-full bg-[#0E0D0C]/80 border border-white/10 text-[#B3ADA3] backdrop-blur-md">
              REEL {String(activeReelIndex + 1).padStart(2, '0')} /{' '}
              {String(PORTFOLIO_CASES.length).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* Center stays open for WebGL 3D Spiral; on mobile supports axis-locked horizontal touch swipe & tap */}
        <div
          ref={stageRef}
          className="flex-1 pointer-events-auto md:pointer-events-none touch-pan-y"
        />

        {/* Bottom Docked Telemetry & Quick Controls */}
        <div className="max-w-5xl mx-auto w-full pointer-events-auto bg-[#0E0D0C]/80 backdrop-blur-xl border border-white/10 rounded-2xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xl">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[11px] sm:text-[11px] tracking-widest text-[#FF0829] uppercase">
              <span className="w-2 h-2 rounded-full bg-[#FF0829] animate-rec-pulse" />
              <span>{currentCase.code}</span>
              <span className="text-[#8A847A]">•</span>
              <span className="text-[#F5F3F1]">
                {currentCase.aspect === '16:9'
                  ? '16:9 HORIZONTAL'
                  : currentCase.aspect === '3:4'
                    ? '3:4 EDITORIAL'
                    : '9:16 VERTICAL'}
              </span>
            </div>
            <h3 className="mt-0.5 font-display text-base sm:text-xl font-bold text-white truncate">
              {currentCase.title}
            </h3>
            <p className="font-mono text-[11px] text-[#B3ADA3] truncate">
              {currentCase.cameraUsed} — {currentCase.colorProfile}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Step selectors 01..05 for each spiral video */}
            <div className="flex items-center gap-1 bg-black/40 border border-white/10 rounded-xl p-1">
              {PORTFOLIO_CASES.map((item, idx) => {
                const isActive = activeReelIndex === idx;
                const isBuffering = Boolean(reelBuffering[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => scrollToReelIndex(idx)}
                    className={`relative px-2.5 py-1.5 rounded-lg font-mono text-[11px] transition-colors ${
                      isActive
                        ? 'bg-[#D6001C] text-white font-bold'
                        : 'text-[#B3ADA3] hover:text-white'
                    }`}
                  >
                    {String(item.id).padStart(2, '0')}
                    {isBuffering && (
                      <span
                        className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-amber-400"
                        title="Carregando vídeo"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {hasAudio && (
              <button
                type="button"
                onClick={() => setIsAudioMuted(!isAudioMuted)}
                aria-label={isAudioMuted ? 'Ativar áudio da espiral' : 'Silenciar áudio'}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-[#F5F3F1] hover:border-[#FF0829]/60 transition-colors"
              >
                {isAudioMuted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-[#B3ADA3]" />
                    <span className="hidden sm:inline">Mudo</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-[#FF0829]" />
                    <span className="hidden sm:inline">Som Ativo</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => setModalCase(currentCase)}
              className="rec-glow-surface inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#D6001C] text-white text-xs font-mono font-semibold uppercase tracking-wider transition-transform duration-200 hover:scale-[1.03]"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Tela Cheia</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

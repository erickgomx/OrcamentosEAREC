import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ChevronDown } from 'lucide-react';
import { HARDWARE_RIGS } from '../../data/portfolioData';
import { navigateToSection } from '../../hooks/useExperienceStore';
import { usePreloaderSelector } from '../../utils/assetPreloader';

/**
 * Acts 1 & 2 in natural downward scroll flow:
 * - Act 1 (#act-portal): Full-screen Portal REC opening hero
 * - Act 2 (#act-hardware): 3 sequential stations (#rig-sony, #rig-canon, #rig-dji)
 *   alternating sides on desktop so each preloaded 3D model has unobstructed screen space.
 */
export function NarrativeTexts() {
  const isReady = usePreloaderSelector((s) => s.isReady);
  const wasReadyOnMountRef = useRef(isReady);
  const [heroRevealed, setHeroRevealed] = useState(false);

  useEffect(() => {
    if (!isReady) {
      setHeroRevealed(false);
      return;
    }

    // Returning via SPA route (no preloader curtain): yield 2 frames so CSS enter transition plays cleanly
    if (wasReadyOnMountRef.current) {
      let raf1 = 0;
      let raf2 = 0;
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setHeroRevealed(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }

    // Fresh load: wait until the rising curtain clears the upper hero band (~440ms) before triggering entrance
    const timer = window.setTimeout(() => setHeroRevealed(true), 440);
    return () => window.clearTimeout(timer);
  }, [isReady]);

  const heroRevealClass = heroRevealed ? 'is-revealed' : '';

  return (
    <div className="relative z-10">
      {/* ACT 1: PORTAL REC HERO
          Top area is reserved for the WebGL particle EA•REC logo. */}
      <section
        id="act-portal"
        aria-label="Abertura EA REC"
        className="relative min-h-[100svh] flex flex-col items-center justify-start px-5 sm:px-6 text-center pt-[28vh] md:pt-[34vh] pb-16"
      >
        <div className="relative flex flex-col items-center">
          {/* Ultra-diffused dark scrim behind hero typography so the dissolving logo never clashes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-20 -inset-y-16 sm:-inset-x-32 sm:-inset-y-24 -z-10 md:blur-3xl"
            style={{
              background:
                'radial-gradient(ellipse 65% 58% at 50% 48%, rgba(3,3,3,0.95) 0%, rgba(3,3,3,0.78) 34%, rgba(3,3,3,0.42) 58%, rgba(3,3,3,0.12) 78%, rgba(3,3,3,0) 100%)',
            }}
          />

          <h1 className="type-hero font-display font-light text-white/70 max-w-[18ch] sm:max-w-5xl">
            <span
              data-reveal="mask"
              style={{ '--reveal-delay': '60ms' } as CSSProperties}
              className={`block [text-shadow:0_6px_32px_rgba(3,3,3,0.92),0_2px_12px_rgba(3,3,3,0.85)] ${heroRevealClass}`}
            >
              Imagem de{' '}
              <span className="font-serif italic font-normal text-white">
                cinema
              </span>
            </span>
            <span
              data-reveal="mask"
              style={{ '--reveal-delay': '200ms' } as CSSProperties}
              className={`block [text-shadow:0_6px_32px_rgba(3,3,3,0.92),0_2px_12px_rgba(3,3,3,0.85)] ${heroRevealClass}`}
            >
              para marcas e histórias<span className="text-[#FF0829]">.</span>
            </span>
          </h1>

          <p
            data-reveal
            style={{ '--reveal-delay': '360ms' } as CSSProperties}
            className={`mt-5 max-w-[33rem] text-[0.94rem] sm:text-[1.02rem] leading-[1.65] text-white/60 [text-shadow:0_2px_16px_rgba(3,3,3,0.95)] ${heroRevealClass}`}
          >
            Filmes comerciais, fotografia editorial e imagens aéreas com drone. Elevamos o nível
            visual da sua empresa e eternizamos seus maiores momentos com acabamento de alto padrão.
          </p>
        </div>

        <div
          data-reveal
          style={{ '--reveal-delay': '500ms' } as CSSProperties}
          className={`mt-8 sm:mt-10 flex flex-col items-center gap-2.5 ${heroRevealClass}`}
        >
          <div className="type-eyebrow inline-flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#0E0D0C]/90 border border-[#FF0829]/45 backdrop-blur-md shadow-[0_0_28px_rgba(255,8,41,0.22)] text-[0.68rem] sm:text-[0.74rem] font-semibold text-white">
            <span className="w-2 h-2 rounded-full bg-[#FF0829] animate-rec-pulse" />
            <span>Role para ver como trabalhamos</span>
          </div>
          <ChevronDown className="w-5 h-5 text-[#FF0829] animate-scroll-cue drop-shadow-[0_0_10px_rgba(255,8,41,0.65)]" />
        </div>
      </section>

      {/* ACT 2: 3 SEQUENTIAL HARDWARE STATIONS */}
      <section id="act-hardware" aria-label="Arsenal e Equipamentos 3D">
        {HARDWARE_RIGS.map((rig, idx) => {
          const isLeftModel = idx % 2 === 0;
          const nextAnchorId =
            HARDWARE_RIGS[idx + 1]?.sectionAnchorId ?? 'act-post';
          const nextLabel =
            HARDWARE_RIGS[idx + 1]?.name ?? 'Pós-Produção';

          const [brand, ...rest] = rig.name.split(' ');
          const model = rest.join(' ');

          return (
            <div
              key={rig.id}
              id={rig.sectionAnchorId}
              className="min-h-[100svh] flex items-end md:items-center pt-[48svh] pb-8 md:py-20 px-4 sm:px-8 md:pl-12 md:pr-28 lg:pl-16 lg:pr-36"
            >
              <div className="max-w-7xl mx-auto w-full flex">
                <div
                  data-reveal={isLeftModel ? 'slide-left' : 'slide-right'}
                  className={`pointer-events-auto w-full md:w-[340px] lg:w-[360px] bg-[#090808]/95 border border-white/[0.08] rounded-2xl p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.75)] ${
                    isLeftModel ? 'md:ml-auto' : 'md:mr-auto'
                  }`}
                >
                  <div
                    data-stagger
                    style={{ '--stagger-delay': '80ms' } as CSSProperties}
                    className="flex items-center justify-between gap-3 font-mono text-[10px] tracking-[0.2em] uppercase text-white/50"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#FF0829] shrink-0" />
                      <span className="truncate">{rig.pillar}</span>
                    </span>
                    <span className="text-white/30 shrink-0 tabular-nums">
                      0{idx + 1} / 03
                    </span>
                  </div>

                  <h2
                    data-stagger
                    style={{ '--stagger-delay': '160ms' } as CSSProperties}
                    className="mt-3 text-[1.7rem] sm:text-[1.95rem] leading-[1.1] tracking-[-0.02em] font-display font-light text-white/75"
                  >
                    {brand}{' '}
                    {model ? (
                      <span className="font-serif italic font-normal text-white">
                        {model}
                      </span>
                    ) : null}
                    <span className="text-[#FF0829]">.</span>
                  </h2>

                  <p
                    data-stagger
                    style={{ '--stagger-delay': '240ms' } as CSSProperties}
                    className="mt-2.5 text-[0.875rem] sm:text-[0.92rem] leading-relaxed font-light text-white/60"
                  >
                    {rig.description}
                  </p>

                  <ul
                    data-stagger
                    style={{ '--stagger-delay': '320ms' } as CSSProperties}
                    className="mt-4 pt-3.5 border-t border-white/[0.07] flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] tracking-[0.12em] uppercase text-white/70"
                    aria-label="Especificações"
                  >
                    {rig.specs.map((spec, specIdx) => (
                      <li key={spec} className="inline-flex items-center gap-2">
                        {specIdx > 0 && (
                          <span aria-hidden="true" className="text-white/25">
                            ·
                          </span>
                        )}
                        <span>{spec}</span>
                      </li>
                    ))}
                  </ul>

                  <div
                    data-stagger
                    style={{ '--stagger-delay': '400ms' } as CSSProperties}
                    className="mt-3.5 flex items-center justify-end"
                  >
                    <button
                      type="button"
                      onClick={() => navigateToSection(nextAnchorId)}
                      className="inline-flex items-center gap-1.5 py-1 font-mono text-[10px] tracking-[0.18em] uppercase text-white/45 hover:text-white transition-colors"
                    >
                      <span>{nextLabel}</span>
                      <ArrowDown className="w-3 h-3 text-[#FF0829]" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}

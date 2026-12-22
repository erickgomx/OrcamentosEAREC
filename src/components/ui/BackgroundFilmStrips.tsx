// ============================================================================
// EAREC AUDIOVISUAL - CENÁRIO DE FUNDO 3D EM ROLOS DE FILME (BackgroundFilmStrips.tsx)
// ============================================================================
// Olá, dev cinematográfico! 🎞️✨
// Este componente cria o efeito assinatura da EAREC: dois rolos de filme 35mm
// girando continuamente nas laterais em um espaço tridimensional com perspectiva (`perspective: 1200px`).
//
// COMO FUNCIONA:
// 1. `SingleFilmFrame`: Desenho vetorial de 1 quadro de película com perfurações (sprockets),
//    vidro reflexivo e bordas iluminadas (rim light).
// 2. `FilmWheel3D`: Monta um cilindro 3D com 18 quadros distribuídos trigonometricamente
//    ao longo de 360° com `rotateX` e `translateZ`.
// 3. Iluminação volumétrica, vinheta gradiente e textura de granulação de película (noise).
// ============================================================================

import React, { useId } from 'react';
import { useTheme } from '../../context/ThemeContext';

/**
 * SingleFilmFrame
 * ---------------
 * Renderiza APENAS UM QUADRO do filme (SVG estático).
 * Será repetido várias vezes para formar a roda.
 * No modo claro, adota acabamento escultural em prata acetinado e vidro pérola
 * (mesma lógica óptica positiva do modo escuro, evitando o aspecto de "negativo").
 */
const SingleFilmFrame = ({ opacity = 1, isDark = true }: { opacity?: number; isDark?: boolean }) => {
  const rawId = useId().replace(/:/g, '');
  const frameGradId = `frame-grad-${rawId}`;
  const stripGradId = `strip-grad-${rawId}`;

  return (
    <div className="w-full h-full relative" style={{ opacity }}>
       {/* Iluminação de Borda (Rim Light) */}
       {isDark ? (
         <>
           <div className="absolute top-0 left-0 w-[2px] h-full bg-gradient-to-b from-white/20 via-white/80 to-white/20 blur-[1px] z-20 mix-blend-overlay" />
           <div className="absolute top-0 right-0 w-[1px] h-full bg-gradient-to-b from-white/10 via-white/50 to-white/10 blur-[1px] z-20 mix-blend-overlay" />
         </>
       ) : (
         <>
           <div className="absolute top-0 left-0 w-[2px] h-full bg-gradient-to-b from-stone-300/30 via-stone-400/80 to-stone-300/30 blur-[0.5px] z-20" />
           <div className="absolute top-0 right-0 w-[1px] h-full bg-gradient-to-b from-stone-300/20 via-stone-400/55 to-stone-300/20 blur-[0.5px] z-20" />
         </>
       )}

       <svg viewBox="0 0 140 90" fill="none" className="w-full h-full block">
          <defs>
            {isDark ? (
              <linearGradient id={frameGradId} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1a1a1a" />
                  <stop offset="40%" stopColor="#333333" />
                  <stop offset="60%" stopColor="#222222" />
                  <stop offset="100%" stopColor="#0a0a0a" />
              </linearGradient>
            ) : (
              <>
                <linearGradient id={stripGradId} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#F5F5F4" />
                    <stop offset="50%" stopColor="#FAFAF9" />
                    <stop offset="100%" stopColor="#F5F5F4" />
                </linearGradient>
                <linearGradient id={frameGradId} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#F5F5F4" />
                    <stop offset="38%" stopColor="#E7E5E4" />
                    <stop offset="68%" stopColor="#D6D3D1" />
                    <stop offset="100%" stopColor="#EAE8E4" />
                </linearGradient>
              </>
            )}
          </defs>

          {/* Fundo do Filme (integra-se suavemente ao fundo de cada tema) */}
          <rect width="140" height="90" fill={isDark ? "#050505" : `url(#${stripGradId})`} />

          {/* Frame da Foto (Interior) */}
          <rect
            x="24"
            y="8"
            width="92"
            height="74"
            rx="3"
            fill={`url(#${frameGradId})`}
            stroke={isDark ? "#444" : "#A8A29E"}
            strokeWidth={isDark ? "0.5" : "0.65"}
          />

          {/* Bisel Especular Interno (Modo Claro) */}
          {!isDark && (
            <rect
              x="24.7"
              y="8.7"
              width="90.6"
              height="72.6"
              rx="2.5"
              stroke="#FFFFFF"
              strokeOpacity="0.9"
              strokeWidth="0.6"
            />
          )}
          
          {/* Reflexo Diagonal (Vidro) */}
          <path
            d="M 24 82 L 116 8 L 116 35 L 24 90 Z"
            fill="white"
            fillOpacity={isDark ? "0.04" : "0.65"}
          />

          {/* Sprockets (Furos) - Alinhados e com contraste positivo em ambos os temas */}
          {/* Esquerda */}
          <rect x="8" y="10" width="8" height="12" rx="1.5" fill={isDark ? "#e5e5e5" : "#D6D3D1"} fillOpacity={isDark ? "0.8" : "0.85"} stroke={isDark ? "none" : "#A8A29E"} strokeWidth={isDark ? "0" : "0.5"} />
          <rect x="8" y="39" width="8" height="12" rx="1.5" fill={isDark ? "#e5e5e5" : "#D6D3D1"} fillOpacity={isDark ? "0.8" : "0.85"} stroke={isDark ? "none" : "#A8A29E"} strokeWidth={isDark ? "0" : "0.5"} />
          <rect x="8" y="68" width="8" height="12" rx="1.5" fill={isDark ? "#e5e5e5" : "#D6D3D1"} fillOpacity={isDark ? "0.8" : "0.85"} stroke={isDark ? "none" : "#A8A29E"} strokeWidth={isDark ? "0" : "0.5"} />

          {/* Direita */}
          <rect x="124" y="10" width="8" height="12" rx="1.5" fill={isDark ? "#e5e5e5" : "#D6D3D1"} fillOpacity={isDark ? "0.8" : "0.85"} stroke={isDark ? "none" : "#A8A29E"} strokeWidth={isDark ? "0" : "0.5"} />
          <rect x="124" y="39" width="8" height="12" rx="1.5" fill={isDark ? "#e5e5e5" : "#D6D3D1"} fillOpacity={isDark ? "0.8" : "0.85"} stroke={isDark ? "none" : "#A8A29E"} strokeWidth={isDark ? "0" : "0.5"} />
          <rect x="124" y="68" width="8" height="12" rx="1.5" fill={isDark ? "#e5e5e5" : "#D6D3D1"} fillOpacity={isDark ? "0.8" : "0.85"} stroke={isDark ? "none" : "#A8A29E"} strokeWidth={isDark ? "0" : "0.5"} />
       </svg>
    </div>
  );
};

/**
 * FilmWheel3D
 * -----------
 * Componente puro que cria o anel de frames.
 * AGORA SEM RESPONSABILIDADE DE POSICIONAMENTO.
 * Recebe apenas props de animação interna.
 */
const FilmWheel3D = ({ 
    speed = 80, 
    direction = 'normal',
    isDark = true
}: { 
    speed?: number, 
    direction?: 'normal' | 'reverse',
    isDark?: boolean
}) => {
    const frameCount = 18; // Quantidade de frames no anel
    const radius = 600;    // Raio do anel
    const frameHeight = 160; // Altura aproximada de cada frame no DOM
    const angleStep = 360 / frameCount;

    return (
        <div style={{ perspective: '1200px', transformStyle: 'preserve-3d' }}>
            <div 
                className="relative w-[180px] md:w-[240px] h-[200px]" // Container base
                style={{ 
                    transformStyle: 'preserve-3d',
                    animation: `spinWheel ${speed}s linear infinite ${direction}`
                }}
            >
                {/* Gerando os segmentos da roda */}
                {Array.from({ length: frameCount }).map((_, i) => (
                    <div
                        key={i}
                        className="absolute top-0 left-0 w-full backface-hidden"
                        style={{
                            height: `${frameHeight}px`,
                            // Mágica 3D: Gira X graus e empurra para fora (Raio)
                            transform: `rotateX(${i * angleStep}deg) translateZ(${radius}px)`,
                            // Ajuste fino para não ver o verso
                            backfaceVisibility: 'hidden', 
                        }}
                    >
                        <SingleFilmFrame opacity={isDark ? 0.9 : 0.88} isDark={isDark} />
                    </div>
                ))}
            </div>

            {/* CSS In-JS para a animação de rotação */}
            <style>{`
                @keyframes spinWheel {
                    from { transform: rotateX(0deg); }
                    to { transform: rotateX(360deg); }
                }
                .backface-hidden {
                    backface-visibility: hidden;
                    -webkit-backface-visibility: hidden;
                }
            `}</style>
        </div>
    );
};

const BackgroundFilmStrips: React.FC = () => {
  const { isDark } = useTheme();

  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden h-screen w-screen bg-white dark:bg-[#080808] transition-colors duration-300">
      
      {/* Luzes Volumétricas de Fundo (radial-gradient puro em vez de blur-[180px] + mix-blend-screen para não travar GPUs mobile) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 18% 12%, rgba(30,41,59,0.28) 0%, transparent 45%), radial-gradient(circle at 82% 88%, rgba(220,38,38,0.09) 0%, transparent 45%)'
            : 'radial-gradient(circle at 18% 12%, rgba(231,229,228,0.55) 0%, transparent 45%), radial-gradient(circle at 82% 88%, rgba(220,38,38,0.05) 0%, transparent 45%)',
        }}
      />

      {/* Rodas 3D apenas em telas médias/grandes — no mobile o compositor trava ao remontar 36 SVGs 3D */}
      <div className="hidden md:block">
        <div className="fixed top-1/2 -translate-y-1/2 -left-[150px] lg:left-[0%] scale-[1.0] lg:scale-[1.1] origin-left">
            <div style={{ transform: 'rotateY(25deg) rotateZ(-8deg)' }}>
               <FilmWheel3D speed={80} direction="normal" isDark={isDark} />
            </div>
        </div>

        <div className="fixed top-1/2 -translate-y-1/2 -right-[150px] lg:right-[0%] scale-[1.05] lg:scale-[1.15] origin-right">
            <div style={{ transform: 'rotateY(-25deg) rotateZ(5deg)' }}>
               <FilmWheel3D speed={100} direction="reverse" isDark={isDark} />
            </div>
        </div>
      </div>

      {/* Máscaras de Gradiente (Vignette) para suavizar apenas as extremidades das rodas */}
      <div className="hidden md:block absolute inset-0 bg-gradient-to-b from-white/65 dark:from-black/60 via-transparent to-white/65 dark:to-black/60 pointer-events-none z-10" />
      <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-white/35 dark:from-black/40 via-transparent to-white/35 dark:to-black/40 pointer-events-none z-10" />
    </div>
  );
};

export default BackgroundFilmStrips;

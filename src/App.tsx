// ============================================================================
// EAREC AUDIOVISUAL - ENTRY WRAPPER APP (src/App.tsx)
// ============================================================================
// Olá, dev! 👋
// Este arquivo é o ponto de montagem principal importado pelo src/main.tsx.
// Ele provê a casca do app, garantindo compatibilidade com o ThemeProvider,
// BackgroundFilmStrips, ThemeToggle no topo direito e renderização das views
// com roteamento SPA e carregamento sob demanda (lazy) para /produtora.
// ============================================================================
import React, { useState, useEffect, useLayoutEffect, useCallback, useRef, Suspense } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Compass, SlidersHorizontal } from 'lucide-react';
import IntroView from './pages/IntroView';
import Loading from './components/ui/Loading';
import Logo from './components/ui/Logo';
import BackgroundFilmStrips from './components/ui/BackgroundFilmStrips';
import ThemeToggle from './components/ui/ThemeToggle';

const ConfirmationView = React.lazy(() => import('./pages/ConfirmationView'));
const QuoteView = React.lazy(() => import('./pages/QuoteView'));
const GuidedQuoteView = React.lazy(() => import('./pages/GuidedQuoteView'));
const QuoteModeSelectorView = React.lazy(() => import('./pages/QuoteModeSelectorView'));
const WelcomeView = React.lazy(() => import('./pages/WelcomeView'));
const PortfolioView = React.lazy(() => import('./pages/PortfolioView'));
const ProdutoraView = React.lazy(() => import('./produtora/ProdutoraApp'));

import { ClientData, QuoteData, QuoteState, ViewState } from './types';
import { mockQuote } from './data/mock';
import { delay } from './lib/utils';
import { AppConfig } from './config/AppConfig';

const EMPTY_CLIENT_DATA: ClientData = {
  name: '',
  location: '',
  date: '',
  contact: ''
};

const getNormalizedLocationPath = (): string => {
  if (typeof window === 'undefined') return '/';
  let raw = window.location.pathname || '/';
  if (window.location.hash) {
    const hashClean = window.location.hash.replace(/^#\/?/, '/');
    if (hashClean && hashClean !== '/') raw = hashClean;
  }
  try {
    const decoded = decodeURIComponent(raw);
    return (decoded.replace(/\/+$/, '') || '/').toLowerCase();
  } catch {
    return raw.toLowerCase();
  }
};

const resolveViewFromLocation = (): ViewState => {
  const p = getNormalizedLocationPath();
  if (p === '/produtora' || p.startsWith('/produtora/')) {
    return 'produtora';
  }
  if (p === '/portfolio' || p === '/portfólio') {
    return 'portfolio';
  }
  if (
    p === '/orcamento/guiado' ||
    p === '/orçamento/guiado' ||
    p === '/orcamentos/guiado' ||
    p === '/orçamentos/guiado' ||
    p === '/guiado'
  ) {
    return 'quote_guided';
  }
  if (
    p === '/orcamento/modo' ||
    p === '/orçamento/modo'
  ) {
    return 'quote_mode';
  }
  if (
    p === '/orcamento/como-funciona' ||
    p === '/orçamento/como-funciona' ||
    p === '/como-funciona'
  ) {
    return 'confirmation';
  }
  if (
    p === '/orcamento' ||
    p === '/orçamento' ||
    p === '/orcamentos' ||
    p === '/orçamentos' ||
    p.startsWith('/orcamento/') ||
    p.startsWith('/orçamento/') ||
    p === '/quote' ||
    p === '/resumo' ||
    p === '/sucesso'
  ) {
    return 'quote';
  }
  if (p === '/welcome' || p === '/cadastro') {
    return 'welcome';
  }
  return 'intro';
};

const App: React.FC = () => {
  const [initialView] = useState<ViewState>(() => resolveViewFromLocation());

  // Splash inicia true, exceto em /produtora que possui seu próprio preloader
  const [showSplash, setShowSplash] = useState(() => initialView !== 'produtora');

  // View inicial sincronizada com a URL acessada
  const [view, setView] = useState<ViewState>(initialView);
  const viewRef = useRef<ViewState>(initialView);
  viewRef.current = view;

  const [isLoading, setIsLoading] = useState(false);
  const isTransitioningRef = useRef(false);
  const [config, setConfig] = useState<QuoteData>(mockQuote);
  const [isQuoteSuccess, setIsQuoteSuccess] = useState(false);
  const [isQuoteInReview, setIsQuoteInReview] = useState(false);

  // Novo estado: Modo Rápido
  const [isQuickMode, setIsQuickMode] = useState(() => initialView === 'quote' || initialView === 'quote_guided');

  const [clientData, setClientData] = useState<ClientData | null>(() => {
    try {
      const saved = localStorage.getItem('earec_client_data');
      if (saved) return JSON.parse(saved);
    } catch {}
    return initialView === 'quote' || initialView === 'quote_guided' ? EMPTY_CLIENT_DATA : null;
  });

  const [quoteState, setQuoteState] = useState<QuoteState>({
    category: null,
    serviceId: 'wedding_base',
    hours: 2,
    qty: 10,
    videoQty: 1,
    addDrone: false,
    addRealTime: false,
    selectionMode: 'duration'
  });

  const changeView = useCallback((nextView: ViewState, urlPath?: string) => {
    setView(nextView);
    if (typeof window !== 'undefined' && urlPath) {
      const current = getNormalizedLocationPath();
      if (current !== urlPath.toLowerCase()) {
        window.history.pushState({}, '', urlPath);
      }
    }
  }, []);

  // === DESIGN SYSTEM INJECTION ===
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--brand-color', AppConfig.BRAND.COLORS.PRIMARY);
    root.style.setProperty('--brand-glow', `${AppConfig.BRAND.COLORS.PRIMARY}80`);
  }, []);

  useEffect(() => {
    if (clientData) {
      localStorage.setItem('earec_client_data', JSON.stringify(clientData));
    }
  }, [clientData]);

  // Controle do Splash Screen
  useEffect(() => {
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);

    if (!showSplash) return;

    // Animação de entrada (Logo + Texto)
    const timer = setTimeout(() => setShowSplash(false), 900);
    return () => clearTimeout(timer);
  }, []);

  // Pré-carrega as rotas lazy em segundo plano após a splash sair (transições instantâneas)
  useEffect(() => {
    if (showSplash) return;
    const prefetch = () => {
      import('./pages/ConfirmationView');
      import('./pages/WelcomeView');
      import('./pages/QuoteModeSelectorView');
      import('./pages/QuoteView');
      import('./pages/GuidedQuoteView');
    };
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(prefetch);
      return () => w.cancelIdleCallback?.(id);
    }
    const id = setTimeout(prefetch, 400);
    return () => clearTimeout(id);
  }, [showSplash]);

  // Sincronização com botões Voltar/Avançar do navegador (popstate / hashchange)
  useEffect(() => {
    const handlePopState = () => {
      const nextView = resolveViewFromLocation();
      if (nextView === 'produtora') {
        setShowSplash(false);
        setIsLoading(false);
      }
      if (nextView === 'quote') {
        setClientData((prev) => prev ?? EMPTY_CLIENT_DATA);
        if (viewRef.current !== 'quote' && viewRef.current !== 'quote_guided') {
          setQuoteState((prev) => ({ ...prev, category: null }));
        }
        setIsQuickMode(true);
      }
      if (nextView === 'quote_guided') {
        setClientData((prev) => prev ?? EMPTY_CLIENT_DATA);
        setIsQuickMode(true);
      }
      setView(nextView);
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  const handleStart = async (data: ClientData) => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    try {
      setClientData(data);
      setIsLoading(true);
      setIsQuoteSuccess(false);
      setQuoteState(prev => ({ ...prev, category: null }));
      await delay(2000);
      setIsLoading(false);
      changeView('quote', '/orcamento');
      window.scrollTo(0, 0);
    } finally {
      isTransitioningRef.current = false;
    }
  };

  const handleOpenModeSelector = () => {
    setIsQuoteSuccess(false);
    changeView('quote_mode', '/orcamento/modo');
    window.scrollTo(0, 0);
  };

  const handleOpenFullOnboarding = () => {
    setIsQuoteSuccess(false);
    changeView('confirmation', '/orcamento/como-funciona');
    window.scrollTo(0, 0);
  };

  const handleQuickStart = async (mode: 'full' | 'guided' = 'full') => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    try {
      setClientData({
        name: '',
        location: '',
        date: '',
        contact: ''
      });
      setQuoteState(prev => ({ ...prev, category: null }));
      setIsQuickMode(true);
      setIsLoading(true);
      setIsQuoteSuccess(false);
      await delay(500);
      setIsLoading(false);
      if (mode === 'guided') {
        changeView('quote_guided', '/orcamento/guiado');
      } else {
        changeView('quote', '/orcamento');
      }
      window.scrollTo(0, 0);
    } finally {
      isTransitioningRef.current = false;
    }
  };

  const handleSwitchToGuided = useCallback(() => {
    setIsQuoteSuccess(false);
    setIsQuoteInReview(false);
    setClientData((prev) => prev ?? EMPTY_CLIENT_DATA);
    setIsQuickMode(true);
    changeView('quote_guided', '/orcamento/guiado');
    window.scrollTo(0, 0);
  }, [changeView]);

  const handleSwitchToFull = useCallback(() => {
    setIsQuoteSuccess(false);
    setIsQuoteInReview(false);
    setClientData((prev) => prev ?? EMPTY_CLIENT_DATA);
    setIsQuickMode(true);
    changeView('quote', '/orcamento');
    window.scrollTo(0, 0);
  }, [changeView]);

  const handleRequestForm = () => {
    changeView('welcome', '/orcamento');
    window.scrollTo(0, 0);
  };

  const handleStartQuoteFromProdutora = useCallback(() => {
    setClientData((prev) => prev ?? EMPTY_CLIENT_DATA);
    setQuoteState((prev) => ({ ...prev, category: null }));
    setIsQuickMode(true);
    setIsQuoteSuccess(false);
    setShowSplash(false);
    setIsLoading(false);
    changeView('quote', '/orcamento');
    window.scrollTo(0, 0);
  }, [changeView]);

  if (view === 'produtora') {
    return (
      <Suspense fallback={<Loading text="Carregando experiência..." />}>
        <ProdutoraView onRequestQuote={handleStartQuoteFromProdutora} />
      </Suspense>
    );
  }

  return (
    <main className="w-full min-h-[100dvh] bg-white dark:bg-[#080808] text-[#18181B] dark:text-[#F4F4F5] selection:bg-brand-DEFAULT selection:text-white overflow-x-hidden font-sans relative transition-colors duration-300">
      {(!showSplash && ((view !== 'quote' && view !== 'quote_guided') || isQuoteSuccess)) && <BackgroundFilmStrips />}
      {/* Controles flutuantes no topo direito: troca de tipo de orcamento + tema */}
      {!showSplash && (
        <div className="fixed top-3 right-3 sm:top-5 sm:right-6 md:top-6 md:right-8 z-[70] flex items-center gap-2">
          {view === 'quote' && !isQuoteSuccess && !isQuoteInReview && (
            <button
              type="button"
              onClick={handleSwitchToGuided}
              className="h-9 px-2.5 sm:px-3.5 rounded-full bg-white/95 dark:bg-[#141414]/90 hover:bg-white dark:hover:bg-[#1c1c1c] border border-stone-200/90 dark:border-white/[0.1] hover:border-brand-DEFAULT/50 text-stone-700 dark:text-neutral-200 hover:text-brand-DEFAULT dark:hover:text-white backdrop-blur-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_25px_rgba(0,0,0,0.6)] transition-all duration-300 flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold cursor-pointer select-none"
              title="Alternar para o modo guiado mantendo suas escolhas"
              aria-label="Alternar para o modo guiado"
            >
              <Compass size={14} />
              <span className="hidden sm:inline">Modo guiado</span>
            </button>
          )}
          {view === 'quote_guided' && !isQuoteSuccess && !isQuoteInReview && (
            <button
              type="button"
              onClick={handleSwitchToFull}
              className="h-9 px-2.5 sm:px-3.5 rounded-full bg-white/95 dark:bg-[#141414]/90 hover:bg-white dark:hover:bg-[#1c1c1c] border border-stone-200/90 dark:border-white/[0.1] hover:border-brand-DEFAULT/50 text-stone-700 dark:text-neutral-200 hover:text-brand-DEFAULT dark:hover:text-white backdrop-blur-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_25px_rgba(0,0,0,0.6)] transition-all duration-300 flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold cursor-pointer select-none"
              title="Ver modo completo"
              aria-label="Alternar para o modo completo"
            >
              <SlidersHorizontal size={14} />
              <span className="hidden sm:inline">Completo</span>
            </button>
          )}
          <ThemeToggle />
        </div>
      )}

      {/* Cinematic Vignette Overlay */}
      <div className="fixed inset-0 pointer-events-none bg-transparent dark:bg-[radial-gradient(circle_at_center,_transparent_0%,_#080808_120%)] z-0 opacity-80 transition-colors duration-300" />

      {/* SPLASH SCREEN */}
      <AnimatePresence mode="wait">
        {showSplash && (
          <motion.div
            key="splash"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white dark:bg-[#080808]"
          >
            <div className="flex flex-col items-center justify-center w-full h-full p-4">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="mb-4"
              >
                <Logo className="w-64 md:w-96" animate={true} />
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.35 }}
                className="flex flex-col items-center"
              >
                <div className="h-px w-16 bg-gradient-to-r from-transparent via-[#DC2626] to-transparent mb-4 opacity-80" />
                <p className="text-stone-900 dark:text-neutral-300 font-sans font-bold text-sm md:text-base tracking-[0.4em] uppercase">
                  Orçamento Facilitado
                </p>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isLoading && <Loading key="loader" />}
      </AnimatePresence>

      <div className="relative">
        {/* Renderiza o conteúdo apenas quando o Splash sai e não está carregando */}
        {!showSplash && !isLoading && (
          <Suspense fallback={<Loading />}>
            {/* 1. TELA "COMO FUNCIONA?" (ANTES DO ORÇAMENTO COMPLETO) */}
            {view === 'confirmation' && (
              <ConfirmationView
                onContinue={() => handleQuickStart('full')}
                onBack={() => changeView('quote_mode', '/orcamento/modo')}
              />
            )}

            {/* 2. MENU PRINCIPAL (INTRO - RAIZ /) */}
            {view === 'intro' && (
              <IntroView
                onContinue={() => {
                  setIsQuickMode(false);
                  changeView('welcome', '/orcamento');
                }}
                onQuickStart={handleOpenModeSelector}
                onOpenProdutora={() => changeView('produtora', '/produtora')}
              />
            )}

            {/* 2.1 SELETOR DE MODO (GUIADO vs COMPLETO) */}
            {view === 'quote_mode' && (
              <QuoteModeSelectorView
                onSelectGuided={() => handleQuickStart('guided')}
                onSelectFull={handleOpenFullOnboarding}
                onBack={() => changeView('intro', '/inicio')}
              />
            )}

            {/* 3. WIZARD (WELCOME) */}
            {view === 'welcome' && (
              <WelcomeView
                onStart={handleStart}
                onBack={() =>
                  isQuickMode
                    ? changeView('quote', '/orcamento')
                    : changeView('intro', '/inicio')
                }
              />
            )}

            {/* 4. CONFIGURADOR (QUOTE - MODO COMPLETO) */}
            {view === 'quote' && (clientData ?? EMPTY_CLIENT_DATA) && (
              <QuoteView
                clientData={clientData ?? EMPTY_CLIENT_DATA}
                onUpdateClientData={setClientData}
                config={config}
                onBack={() =>
                  changeView(
                    isQuickMode ? 'quote_mode' : 'welcome',
                    isQuickMode ? '/orcamento/modo' : '/orcamento'
                  )
                }
                onNavigateHome={() => changeView('intro', '/inicio')}
                onSwitchToGuided={handleSwitchToGuided}
                quoteState={quoteState}
                setQuoteState={setQuoteState}
                onSuccess={() => setIsQuoteSuccess(true)}
                onResetQuote={() => {
                  setIsQuoteSuccess(false);
                  setIsQuoteInReview(false);
                }}
                onReviewStateChange={setIsQuoteInReview}
                isQuickMode={isQuickMode}
                onRequestForm={handleRequestForm}
              />
            )}

            {/* 4.1 CONFIGURADOR GUIADO (QUOTE_GUIDED) */}
            {view === 'quote_guided' && (clientData ?? EMPTY_CLIENT_DATA) && (
              <GuidedQuoteView
                clientData={clientData ?? EMPTY_CLIENT_DATA}
                onUpdateClientData={setClientData}
                config={config}
                onBack={() => changeView('quote_mode', '/orcamento/modo')}
                onNavigateHome={() => changeView('intro', '/inicio')}
                onSwitchToFull={handleSwitchToFull}
                quoteState={quoteState}
                setQuoteState={setQuoteState}
                onSuccess={() => setIsQuoteSuccess(true)}
                onResetQuote={() => {
                  setIsQuoteSuccess(false);
                  setIsQuoteInReview(false);
                }}
                onReviewStateChange={setIsQuoteInReview}
                isQuickMode={isQuickMode}
              />
            )}

            {/* 5. ROTA /PORTFOLIO */}
            {view === 'portfolio' && (
              <PortfolioView
                onNavigateHome={() => changeView('intro', '/inicio')}
                onStartQuote={handleOpenModeSelector}
              />
            )}
          </Suspense>
        )}
      </div>
    </main>
  );
};

export default App;

// ============================================================================
// EAREC AUDIOVISUAL - SELETOR DE MODO DE ORÇAMENTO (QuoteModeSelectorView.tsx)
// ============================================================================
// Seletor minimalista alinhado exatamente à linguagem visual da IntroView:
// duas ações horizontais claras e diretas (Guiado vs. Completo).
// ============================================================================

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Compass, SlidersHorizontal } from 'lucide-react';
import Logo from '../components/ui/Logo';
import { organicItemVariants, pageContainerVariants } from '../lib/animations';

interface QuoteModeSelectorViewProps {
  onSelectGuided: () => void;
  onSelectFull: () => void;
  onBack: () => void;
}

const QuoteModeSelectorView: React.FC<QuoteModeSelectorViewProps> = ({
  onSelectGuided,
  onSelectFull,
  onBack,
}) => {
  return (
    <div className="w-full min-h-[100dvh] flex flex-col items-center justify-center relative overflow-hidden px-4 md:px-6">
      {/* Iluminação ambiente sutil (igual à IntroView) */}
      <div className="absolute top-1/4 -left-32 w-[500px] h-[500px] bg-brand-DEFAULT/5 dark:bg-red-950/20 blur-[140px] rounded-full pointer-events-none dark:mix-blend-screen" />
      <div className="absolute bottom-1/4 -right-32 w-[500px] h-[500px] bg-amber-500/5 dark:bg-neutral-800/25 blur-[160px] rounded-full pointer-events-none dark:mix-blend-screen" />

      {/* Botão Voltar */}
      <button
        type="button"
        onClick={onBack}
        className="fixed top-3 left-3 sm:top-5 sm:left-6 md:top-6 md:left-8 z-[60] p-2.5 rounded-full bg-white/90 dark:bg-white/[0.05] border border-stone-200/90 dark:border-white/[0.08] hover:bg-stone-50 dark:hover:bg-white/10 text-stone-700 dark:text-neutral-300 hover:text-stone-950 dark:hover:text-white transition-all flex items-center gap-1.5 shadow-sm dark:shadow-none backdrop-blur-md cursor-pointer"
        title="Voltar ao Início"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>

      <motion.div
        variants={pageContainerVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        className="relative z-10 w-full max-w-xl text-center my-auto py-8"
      >
        {/* Logo */}
        <motion.div variants={organicItemVariants} className="flex justify-center mb-8 md:mb-10">
          <div className="relative">
            <div className="absolute inset-0 bg-brand-DEFAULT/10 blur-2xl rounded-full scale-110 pointer-events-none" />
            <Logo className="w-56 sm:w-64 md:w-72 relative z-10" />
          </div>
        </motion.div>

        <div className="flex flex-col gap-6 p-1">
          {/* Pergunta direta */}
          <motion.h1
            variants={organicItemVariants}
            className="text-stone-900 dark:text-neutral-100 text-xl sm:text-2xl md:text-3xl font-serif leading-snug"
          >
            Como prefere fazer seu orçamento?
          </motion.h1>

          {/* Duas opções lado a lado (empilha no mobile) */}
          <motion.div
            variants={organicItemVariants}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4"
          >
            {/* Opção 1: Guiado */}
            <motion.button
              type="button"
              onClick={onSelectGuided}
              className="relative w-full h-full cursor-pointer group rounded-2xl overflow-hidden transition-all duration-300 border-2 border-brand-DEFAULT/60 hover:border-brand-DEFAULT bg-white/95 dark:bg-[#141414]/90 hover:bg-white dark:hover:bg-[#1a1a1a] shadow-[0_12px_32px_-6px_rgba(220,38,38,0.16)] hover:shadow-[0_14px_38px_-5px_rgba(220,38,38,0.28)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.65)] dark:hover:shadow-[0_0_32px_rgba(220,38,38,0.3)] backdrop-blur-xl p-5 sm:p-6 flex sm:flex-col items-center sm:text-center gap-4"
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            >
              <span className="hidden sm:inline-block rounded-full bg-brand-DEFAULT text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5">
                Mais fácil
              </span>
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-brand-DEFAULT/12 border border-brand-DEFAULT/25 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
                <Compass size={24} className="text-brand-DEFAULT" />
              </div>
              <div className="flex-1 text-left sm:text-center min-w-0">
                <div className="flex items-center gap-2 sm:justify-center">
                  <span className="font-sans font-bold text-base sm:text-lg text-stone-900 dark:text-neutral-100 group-hover:text-brand-DEFAULT transition-colors leading-tight">
                    Guiado
                  </span>
                  <span className="sm:hidden rounded-full bg-brand-DEFAULT text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5">
                    Mais fácil
                  </span>
                </div>
                <div className="text-xs sm:text-sm text-stone-500 dark:text-neutral-400 mt-1">
                  Cardápio visual passo a passo
                </div>
              </div>
              <ArrowRight size={18} className="sm:hidden text-brand-DEFAULT shrink-0" />
            </motion.button>

            {/* Opção 2: Completo */}
            <motion.button
              type="button"
              onClick={onSelectFull}
              className="w-full h-full cursor-pointer group rounded-2xl overflow-hidden transition-all duration-300 border border-stone-200/90 dark:border-white/[0.08] hover:border-stone-300 dark:hover:border-white/25 bg-white/95 dark:bg-[#121212]/85 hover:bg-white dark:hover:bg-[#181818]/90 shadow-[0_10px_30px_-5px_rgba(0,0,0,0.06)] hover:shadow-[0_15px_35px_-5px_rgba(0,0,0,0.1)] dark:shadow-[0_10px_40px_rgba(0,0,0,0.6)] dark:hover:shadow-[0_0_25px_rgba(255,255,255,0.06)] backdrop-blur-xl p-5 sm:p-6 flex sm:flex-col items-center sm:text-center gap-4"
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 400, damping: 25 }}
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-stone-100 dark:bg-white/[0.05] border border-stone-200/80 dark:border-white/[0.08] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300">
                <SlidersHorizontal size={22} className="text-stone-700 dark:text-neutral-200" />
              </div>
              <div className="flex-1 text-left sm:text-center min-w-0">
                <div className="font-sans font-semibold text-base sm:text-lg text-stone-900 dark:text-neutral-100 group-hover:text-brand-DEFAULT transition-colors leading-tight">
                  Completo
                </div>
                <div className="text-xs sm:text-sm text-stone-500 dark:text-neutral-400 mt-1">
                  Todas as opções
                </div>
              </div>
              <ArrowRight size={18} className="sm:hidden text-stone-400 dark:text-neutral-500 group-hover:text-brand-DEFAULT shrink-0" />
            </motion.button>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default QuoteModeSelectorView;

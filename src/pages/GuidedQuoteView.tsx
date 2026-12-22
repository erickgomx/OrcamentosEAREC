// ============================================================================
// EAREC AUDIOVISUAL - ORÇAMENTO GUIADO ESTILO TOTEM (GuidedQuoteView.tsx)
// ============================================================================
// Inspirado nos totens de autoatendimento (McDonald's): zero curva de aprendizado.
//
//   1. OCASIÃO      -> fotos grandes com preço inicial, um toque.
//   2. PACOTE       -> cards visuais com o que está incluso + preço, um toque.
//   3. EXTRAS       -> ajustes e adicionais (+ Adicionar / − +) com total ao vivo.
//   4. ENVIAR       -> SummaryView / SuccessView (WhatsApp + QR Code).
//
// - 100% dos preços vêm do PricingEngine (nenhum valor duplicado).
// - Botão "Voltar" físico do celular/navegador volta etapa por etapa sem sair.
// - Escolhas são preservadas ao alternar entre modo Guiado e Completo.
// ============================================================================

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  Building2,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Film,
  Image as ImageIcon,
  MapPin,
  MessageCircle,
  Minus,
  Plane,
  Plus,
  Scissors,
  Smartphone,
  Sparkles,
  User,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { ClientData, PricingContext, QuoteData, QuoteState } from '../types';
import { AppConfig } from '../config/AppConfig';
import { PricingEngine } from '../core/PricingEngine';
import { LocationService } from '../services/LocationService';
import { cn, formatCurrency } from '../lib/utils';
import { backdropVariants, modalVariants, wizardStepVariants } from '../lib/animations';
import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';
import AnimatedPrice from '../components/ui/AnimatedPrice';
import SummaryView from './SummaryView';
import SuccessView from './SuccessView';
import {
  MENU_CATEGORIES,
  MenuCategoryId,
  MenuItem,
  findItemForState,
  freshState,
  getCategory,
  getItemsByCategory,
  getMenuItem,
} from '../data/guidedMenu';

const LocationMapModal = React.lazy(() => import('../components/ui/LocationMapModal'));

interface GuidedQuoteViewProps {
  clientData: ClientData;
  onUpdateClientData: (data: ClientData) => void;
  config: QuoteData;
  quoteState: QuoteState;
  setQuoteState: React.Dispatch<React.SetStateAction<QuoteState>>;
  onBack: () => void;
  onNavigateHome?: () => void;
  onSwitchToFull: () => void;
  onSuccess: () => void;
  onResetQuote?: () => void;
  onReviewStateChange?: (inReview: boolean) => void;
  isQuickMode?: boolean;
}

type Screen = 'category' | 'packages' | 'customize' | 'summary' | 'success';

interface GuidedHistoryPayload {
  __earecGuided: true;
  stack: Screen[];
  categoryId: MenuCategoryId | null;
  itemId: string | null;
}

const PROGRESS_STEPS: { screen: Screen; label: string }[] = [
  { screen: 'category', label: 'Ocasião' },
  { screen: 'packages', label: 'Pacote' },
  { screen: 'customize', label: 'Extras' },
  { screen: 'summary', label: 'Enviar' },
];

const SOCIAL_FLEX_SERVICES: QuoteState['serviceId'][] = [
  'birthday',
  'fifteen',
  'fifteen_reduced',
  'cha_revelacao',
  'baptism',
  'social_party',
  'social_event',
];

const DEVICE_SERVICES: QuoteState['serviceId'][] = ['wedding_essence', 'comm_video', 'comm_combo', 'social_video'];

/** "R$ 1.750" para valores inteiros (cards) e "R$ 12,50" quando houver centavos. */
const formatPrice = (value: number) =>
  Number.isInteger(value) ? `R$ ${value.toLocaleString('pt-BR')}` : formatCurrency(value);

const signedPrice = (delta: number) => (delta > 0 ? `+${formatPrice(delta)}` : delta < 0 ? `-${formatPrice(-delta)}` : 'Incluso');

const EMPTY_STATE: QuoteState = {
  category: null,
  serviceId: 'wedding_base',
  hours: 2,
  qty: 8,
  videoQty: 0,
  addDrone: false,
  droneQty: 0,
  addRealTime: false,
  selectionMode: 'duration',
  projectType: 'personal',
  videoDevice: 'mobile',
};

const readGuidedHistory = (raw: unknown): GuidedHistoryPayload | null => {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Partial<GuidedHistoryPayload>;
  if (candidate.__earecGuided === true && Array.isArray(candidate.stack) && candidate.stack.length > 0) {
    return {
      __earecGuided: true,
      stack: candidate.stack,
      categoryId: candidate.categoryId ?? null,
      itemId: candidate.itemId ?? null,
    };
  }
  return null;
};

// ============================================================================
// PEÇAS VISUAIS REUTILIZÁVEIS (PADRÃO TOTEM)
// ============================================================================

const Section: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => (
  <section className="w-full rounded-3xl border border-stone-200/90 dark:border-white/[0.08] bg-white dark:bg-[#121212] p-4 sm:p-5 shadow-[0_6px_24px_-8px_rgba(0,0,0,0.06)] dark:shadow-none">
    <div className="mb-3.5">
      <h3 className="font-bold text-base sm:text-[17px] text-stone-900 dark:text-white leading-tight">{title}</h3>
      {hint && <p className="text-xs sm:text-[13px] text-stone-500 dark:text-neutral-400 mt-0.5">{hint}</p>}
    </div>
    <div className="flex flex-col gap-2.5">{children}</div>
  </section>
);

interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  hint: string;
  tag: string;
  icon: React.ReactNode;
}

function ChoiceGroup<T extends string>({
  options,
  value,
  onChange,
  name,
}: {
  options: ChoiceOption<T>[];
  value: T | undefined;
  onChange: (v: T) => void;
  name: string;
}) {
  return (
    <div role="radiogroup" aria-label={name} className="grid grid-cols-2 gap-2.5">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative text-left rounded-2xl border-2 p-3.5 sm:p-4 transition-all duration-200 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-DEFAULT/60',
              active
                ? 'border-brand-DEFAULT bg-brand-DEFAULT/[0.06] dark:bg-brand-DEFAULT/[0.12] shadow-[0_6px_20px_-6px_rgba(220,38,38,0.28)]'
                : 'border-stone-200 dark:border-white/10 bg-stone-50/70 dark:bg-white/[0.02] hover:border-stone-300 dark:hover:border-white/25'
            )}
          >
            <span
              className={cn(
                'absolute top-3 right-3 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors',
                active ? 'bg-brand-DEFAULT border-brand-DEFAULT text-white' : 'border-stone-300 dark:border-white/20 text-transparent'
              )}
            >
              <Check size={12} strokeWidth={3} />
            </span>
            <span className={cn('block mb-2', active ? 'text-brand-DEFAULT' : 'text-stone-500 dark:text-neutral-400')}>{opt.icon}</span>
            <span className="block font-bold text-sm sm:text-[15px] text-stone-900 dark:text-white leading-tight pr-6">{opt.label}</span>
            <span className="block text-[11px] sm:text-xs text-stone-500 dark:text-neutral-400 mt-1 leading-snug">{opt.hint}</span>
            <span className={cn('inline-block mt-2 text-xs font-price font-bold', active ? 'text-brand-DEFAULT' : 'text-stone-700 dark:text-neutral-200')}>
              {opt.tag}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Stepper estilo totem:
 * - Se `addFromZero` for definido e `value === 0`, exibe um botão único "+ Adicionar" (igual aos extras).
 * - Quando ativo (`value > 0`), exibe `− [valor] +` com alvos de toque amplos (44x44px) e borda destacada se opcional.
 */
const Stepper: React.FC<{
  label: string;
  hint?: string;
  value: number;
  unit: string;
  canDecrease: boolean;
  canIncrease: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  /** Quando definido, `value === 0` mostra "+ Adicionar" e salta para `addFromZero`. */
  addFromZero?: number;
  onAddFromZero?: () => void;
  addPriceLabel?: string;
  tag?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}> = ({
  label,
  hint,
  value,
  unit,
  canDecrease,
  canIncrease,
  onDecrease,
  onIncrease,
  addFromZero,
  onAddFromZero,
  addPriceLabel,
  tag,
  icon,
  children,
}) => {
  const isOptional = typeof addFromZero === 'number';
  const isZero = isOptional && value === 0;
  const isHighlighted = isOptional && value > 0;

  return (
    <div
      className={cn(
        'rounded-2xl border-2 p-3 sm:p-3.5 transition-all',
        isHighlighted
          ? 'border-brand-DEFAULT bg-brand-DEFAULT/[0.06] dark:bg-brand-DEFAULT/[0.12]'
          : 'border-stone-200 dark:border-white/10 bg-stone-50/70 dark:bg-white/[0.02]'
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {icon && <span className="text-brand-DEFAULT shrink-0">{icon}</span>}
          <div className="min-w-0">
            <p className="font-semibold text-sm sm:text-[15px] text-stone-900 dark:text-white leading-tight">{label}</p>
            {hint && <p className="text-[11px] sm:text-xs text-stone-500 dark:text-neutral-400 mt-0.5 leading-snug">{hint}</p>}
            {tag && <p className="text-xs font-price font-bold text-brand-DEFAULT mt-0.5">{tag}</p>}
          </div>
        </div>

        {isZero ? (
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            {addPriceLabel && <span className="font-price font-bold text-sm text-stone-900 dark:text-white">{addPriceLabel}</span>}
            <button
              type="button"
              onClick={onAddFromZero ?? onIncrease}
              className="inline-flex items-center gap-1 rounded-full bg-stone-200/90 hover:bg-brand-DEFAULT dark:bg-white/10 dark:hover:bg-brand-DEFAULT text-stone-800 hover:text-white dark:text-neutral-100 px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus size={13} strokeWidth={3} /> Adicionar
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onDecrease}
              disabled={!canDecrease}
              aria-label={`Diminuir ${label}`}
              className="w-11 h-11 rounded-full border-2 border-stone-300 dark:border-white/15 bg-white dark:bg-black/30 flex items-center justify-center text-stone-700 dark:text-neutral-200 hover:border-brand-DEFAULT hover:text-brand-DEFAULT disabled:opacity-30 disabled:hover:border-stone-300 disabled:hover:text-stone-700 transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <Minus size={18} />
            </button>
            <div className="min-w-[3.25rem] text-center leading-none" aria-live="polite">
              <span className="text-xl font-price font-bold text-stone-900 dark:text-white">{value}</span>
              <span className="block text-[10px] text-stone-500 dark:text-neutral-400 mt-0.5">{unit}</span>
            </div>
            <button
              type="button"
              onClick={onIncrease}
              disabled={!canIncrease}
              aria-label={`Aumentar ${label}`}
              className="w-11 h-11 rounded-full bg-brand-DEFAULT text-white flex items-center justify-center hover:bg-[#B91C1C] disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed shadow-[0_4px_14px_rgba(220,38,38,0.35)]"
            >
              <Plus size={18} />
            </button>
          </div>
        )}
      </div>

      {children && !isZero && <div className="mt-3 pt-3 border-t border-stone-200/80 dark:border-white/10">{children}</div>}
    </div>
  );
};

const ExtraToggle: React.FC<{
  active: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  label: string;
  hint: string;
  price: string;
  actionLabels?: { idle: string; active: string };
}> = ({ active, onToggle, icon, label, hint, price, actionLabels }) => (
  <button
    type="button"
    onClick={onToggle}
    aria-pressed={active}
    className={cn(
      'w-full flex items-center justify-between gap-3 rounded-2xl border-2 p-3 sm:p-3.5 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-DEFAULT/60',
      active
        ? 'border-brand-DEFAULT bg-brand-DEFAULT/[0.06] dark:bg-brand-DEFAULT/[0.12]'
        : 'border-stone-200 dark:border-white/10 bg-stone-50/70 dark:bg-white/[0.02] hover:border-stone-300 dark:hover:border-white/25'
    )}
  >
    <div className="flex items-center gap-3 min-w-0">
      <span className="text-brand-DEFAULT shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="font-semibold text-sm sm:text-[15px] text-stone-900 dark:text-white leading-tight">{label}</p>
        <p className="text-[11px] sm:text-xs text-stone-500 dark:text-neutral-400 mt-0.5 leading-snug">{hint}</p>
      </div>
    </div>
    <div className="flex flex-col items-end gap-1.5 shrink-0">
      <span className="font-price font-bold text-sm text-stone-900 dark:text-white">{price}</span>
      <span
        className={cn(
          'inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors',
          active ? 'bg-brand-DEFAULT text-white' : 'bg-stone-200/90 dark:bg-white/10 text-stone-800 dark:text-neutral-100'
        )}
      >
        {active ? (
          <>
            <Check size={12} strokeWidth={3} /> {actionLabels?.active || 'Adicionado'}
          </>
        ) : (
          <>
            <Plus size={12} strokeWidth={3} /> {actionLabels?.idle || 'Adicionar'}
          </>
        )}
      </span>
    </div>
  </button>
);

// ============================================================================
// TELA PRINCIPAL
// ============================================================================

const GuidedQuoteView: React.FC<GuidedQuoteViewProps> = ({
  clientData,
  onUpdateClientData,
  config,
  quoteState,
  setQuoteState,
  onBack,
  onNavigateHome,
  onSuccess,
  onResetQuote,
  onReviewStateChange,
  isQuickMode = true,
}) => {
  // Restaura a partir do history.state (se voltou pelo navegador) ou do quoteState (se veio do modo Completo)
  const initialSetup = useMemo(() => {
    const savedHistory = typeof window !== 'undefined' ? readGuidedHistory(window.history.state) : null;
    if (savedHistory) {
      return {
        fromHistory: true,
        stack: savedHistory.stack,
        categoryId: savedHistory.categoryId,
        itemId: savedHistory.itemId,
      };
    }
    const matched = findItemForState(quoteState);
    if (matched) {
      const restoredStack: Screen[] =
        matched.categoryId === 'builder' ? ['category', 'customize'] : ['category', 'packages', 'customize'];
      return {
        fromHistory: false,
        stack: restoredStack,
        categoryId: matched.categoryId,
        itemId: matched.id,
      };
    }
    return {
      fromHistory: false,
      stack: ['category'] as Screen[],
      categoryId: null,
      itemId: null,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [stack, setStack] = useState<Screen[]>(initialSetup.stack);
  const [activeCategory, setActiveCategory] = useState<MenuCategoryId | null>(initialSetup.categoryId);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(initialSetup.itemId);
  const [direction, setDirection] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('Pix');
  const [distance, setDistance] = useState(0);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isNameModalOpen, setIsNameModalOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [tempName, setTempName] = useState('');

  const stackRef = useRef(stack);
  stackRef.current = stack;
  const activeCategoryRef = useRef(activeCategory);
  activeCategoryRef.current = activeCategory;
  const selectedItemRef = useRef(selectedItemId);
  selectedItemRef.current = selectedItemId;

  const historyInitRef = useRef(false);
  const lastPushKeyRef = useRef<{ key: string; time: number }>({ key: '', time: 0 });

  const screen = stack[stack.length - 1];
  const selectedItem = getMenuItem(selectedItemId);
  const category = getCategory(activeCategory);

  // ------------------------------------------------------------------ NAVEGAÇÃO & HISTÓRICO
  const scrollTop = () => window.scrollTo(0, 0);

  const writeHistory = useCallback(
    (mode: 'push' | 'replace', nextStack: Screen[], nextCat: MenuCategoryId | null, nextItem: string | null) => {
      if (typeof window === 'undefined') return;
      const payload: GuidedHistoryPayload = {
        __earecGuided: true,
        stack: nextStack,
        categoryId: nextCat,
        itemId: nextItem,
      };
      if (mode === 'replace') {
        window.history.replaceState({ ...(window.history.state || {}), ...payload }, '');
      } else {
        window.history.pushState(payload, '');
      }
    },
    []
  );

  // Inicializa o history.state ao montar pela primeira vez (sem duplicar se veio de popstate)
  useEffect(() => {
    if (historyInitRef.current || typeof window === 'undefined') return;
    historyInitRef.current = true;
    if (initialSetup.fromHistory) return;

    // Carimba a raiz ['category'] na entrada atual
    writeHistory('replace', ['category'], initialSetup.categoryId, null);
    // Se abriu restaurando pacote do modo Completo, empilha os passos intermediários para o botão Voltar funcionar
    for (let i = 1; i < initialSetup.stack.length; i++) {
      const partial = initialSetup.stack.slice(0, i + 1);
      writeHistory('push', partial, initialSetup.categoryId, i === initialSetup.stack.length - 1 ? initialSetup.itemId : null);
    }
  }, [initialSetup, writeHistory]);

  // Sincroniza Voltar / Avançar do navegador e gesto de voltar do celular
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const saved = readGuidedHistory(e.state);
      if (!saved) return;
      const prevLen = stackRef.current.length;
      setDirection(saved.stack.length >= prevLen ? 1 : -1);
      stackRef.current = saved.stack;
      activeCategoryRef.current = saved.categoryId;
      selectedItemRef.current = saved.itemId;
      setStack(saved.stack);
      setActiveCategory(saved.categoryId);
      setSelectedItemId(saved.itemId);
      setIsDetailsOpen(false);
      setIsMapOpen(false);
      setIsNameModalOpen(false);
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const pushScreen = useCallback(
    (next: Screen, nextCat: MenuCategoryId | null = activeCategoryRef.current, nextItem: string | null = selectedItemRef.current) => {
      const key = `${next}:${nextCat ?? ''}:${nextItem ?? ''}`;
      const now = Date.now();
      if (lastPushKeyRef.current.key === key && now - lastPushKeyRef.current.time < 220) return;
      lastPushKeyRef.current = { key, time: now };

      const cur = stackRef.current;
      if (cur[cur.length - 1] === next) {
        writeHistory('replace', cur, nextCat, nextItem);
        return;
      }
      const updated = [...cur, next];
      stackRef.current = updated;
      setDirection(1);
      setStack(updated);
      setIsDetailsOpen(false);
      writeHistory('push', updated, nextCat, nextItem);
      scrollTop();
    },
    [writeHistory]
  );

  /** Volta N telas mantendo o botão físico do navegador sincronizado. */
  const goBackBy = useCallback(
    (count: number) => {
      const cur = stackRef.current;
      if (cur.length <= 1) {
        onBack();
        return;
      }
      const steps = Math.min(count, cur.length - 1);
      const currentSaved = typeof window !== 'undefined' ? readGuidedHistory(window.history.state) : null;
      if (currentSaved && currentSaved.stack.length > steps) {
        window.history.go(-steps);
      } else {
        const updated = cur.slice(0, cur.length - steps);
        stackRef.current = updated;
        setDirection(-1);
        setStack(updated);
        setIsDetailsOpen(false);
        writeHistory('replace', updated, activeCategoryRef.current, selectedItemRef.current);
        scrollTop();
      }
    },
    [onBack, writeHistory]
  );

  // ------------------------------------------------------------------ DISTÂNCIA
  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();
    const updateDistance = async () => {
      if (clientData.location && clientData.location.length > 3) {
        const dist = await LocationService.calculateDistance(clientData.location, controller.signal);
        if (isMounted) setDistance(dist);
      } else if (isMounted) {
        setDistance(0);
      }
    };
    updateDistance();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [clientData.location]);

  // ------------------------------------------------------------------ PREÇOS
  const isFinalScreen = screen === 'summary' || screen === 'success';

  useEffect(() => {
    onReviewStateChange?.(isFinalScreen);
    return () => onReviewStateChange?.(false);
  }, [isFinalScreen, onReviewStateChange]);

  const { totalPrice, priceBreakdown } = useMemo(() => {
    const context: PricingContext = {
      pricePerKm: config.pricePerKm,
      photoUnitPrice: config.photoUnitPrice,
      videoUnitPrice: config.videoUnitPrice,
      distance,
      isQuickMode,
      includeFreight: isFinalScreen,
    };
    const result = PricingEngine.calculate(quoteState, context);
    return { totalPrice: result.totalPrice, priceBreakdown: result.breakdown };
  }, [quoteState, config, distance, isQuickMode, isFinalScreen]);

  /** Preço "de vitrine" (sem frete) de qualquer estado — usado em cards e deltas. */
  const priceOf = useCallback(
    (s: QuoteState) =>
      PricingEngine.calculate(s, {
        pricePerKm: config.pricePerKm,
        photoUnitPrice: config.photoUnitPrice,
        videoUnitPrice: config.videoUnitPrice,
        distance: 0,
        isQuickMode,
        includeFreight: false,
      }).totalPrice,
    [config, isQuickMode]
  );

  const deltaOf = useCallback((patch: Partial<QuoteState>) => priceOf({ ...quoteState, ...patch }) - priceOf(quoteState), [priceOf, quoteState]);

  const itemPrices = useMemo(() => {
    const map: Record<string, number> = {};
    MENU_CATEGORIES.forEach((c) => getItemsByCategory(c.id).forEach((item) => (map[item.id] = priceOf(item.build(EMPTY_STATE)))));
    return map;
  }, [priceOf]);

  const categoryFromPrice = useMemo(() => {
    const map: Partial<Record<MenuCategoryId, number>> = {};
    MENU_CATEGORIES.forEach((c) => {
      if (c.sampleFromState) {
        const val = priceOf(c.sampleFromState(EMPTY_STATE));
        if (val > 0) map[c.id] = val;
        return;
      }
      const prices = getItemsByCategory(c.id)
        .map((i) => itemPrices[i.id])
        .filter((v) => v > 0);
      if (prices.length) map[c.id] = Math.min(...prices);
    });
    return map;
  }, [itemPrices, priceOf]);

  // ------------------------------------------------------------------ RÓTULOS (resumo / WhatsApp)
  const categoryLabels: Record<string, string> = {
    video_production: 'Monte seu Pacote',
    wedding: 'Casamento',
    social: 'Social',
    commercial: 'Comercial',
    studio: 'Estúdio',
    custom: 'Personalizado',
  };

  const deviceName = quoteState.videoDevice === 'camera' ? 'Câmera' : 'Mobile';

  const serviceLabel = quoteState.category
    ? quoteState.category === 'commercial' && quoteState.serviceId === 'comm_video'
      ? `Comércio (Vídeo ${deviceName})`
      : quoteState.category === 'commercial' && quoteState.serviceId === 'comm_combo'
      ? `Pacote Comercial (${deviceName})`
      : quoteState.category === 'social' && quoteState.serviceId === 'social_video'
      ? `Vídeo Social (${deviceName})`
      : quoteState.category === 'social' && quoteState.serviceId === 'mesversario'
      ? `Mêsversário (${quoteState.mesversarioPlan === 'annual' ? 'Pacote Anual' : 'Avulso'})`
      : quoteState.category === 'wedding' && quoteState.serviceId === 'wedding_essence'
      ? `Pacote Mais Essência (${deviceName})`
      : AppConfig.getServiceLabel(quoteState.category, quoteState.serviceId)
    : '';

  const isStudioEnvironment =
    quoteState.category === 'studio' ||
    (quoteState.category === 'commercial' && quoteState.commercialMode === 'studio') ||
    (quoteState.category === 'social' && quoteState.serviceId === 'mesversario' && quoteState.commercialMode === 'studio');

  const isNoTravelCost = isStudioEnvironment || quoteState.category === 'custom' || quoteState.serviceId === 'edit_only';

  const activeAddons = useMemo(() => {
    const items: string[] = [];
    if (quoteState.selectionMode === 'duration' && quoteState.category !== 'studio') {
      const baseH = quoteState.category === 'social' && quoteState.serviceId === 'graduation' ? 4 : 2;
      if (quoteState.hours > baseH && quoteState.serviceId !== 'mesversario') items.push(`Horas Extras (+${quoteState.hours - baseH}h)`);
    }
    if (quoteState.category === 'studio' && quoteState.serviceId === 'studio_video' && quoteState.hours > 2) {
      items.push(`Horas Extras (+${quoteState.hours - 2}h)`);
    }
    if (quoteState.addDrone && ['wedding', 'social', 'commercial'].includes(quoteState.category || '')) items.push('Drone (Aéreo)');
    if (quoteState.addRealTime) items.push('Fotos em Tempo Real');
    if ((quoteState.category === 'social' || quoteState.category === 'wedding') && quoteState.serviceId !== 'social_video' && quoteState.videoQty > 0) {
      const isEssence = quoteState.category === 'wedding' && quoteState.serviceId === 'wedding_essence';
      items.push(`${isEssence ? 'Vídeo Extra' : 'Vídeo'} (${deviceName}) x${quoteState.videoQty}`);
    }
    if (quoteState.category === 'commercial' && quoteState.serviceId === 'comm_combo') {
      if (quoteState.qty > 10) items.push(`Fotos Extras (+${quoteState.qty - 10})`);
      if (quoteState.videoQty > 1) items.push(`Vídeos Extras (${deviceName}) x${quoteState.videoQty - 1}`);
    }
    if (quoteState.category === 'studio' && quoteState.serviceId === 'studio_video') {
      if ((quoteState.edit30sQty || 0) > 0) items.push(`Edição 30s x${quoteState.edit30sQty}`);
      if ((quoteState.edit1minQty || 0) > 0) items.push(`Edição 1min x${quoteState.edit1minQty}`);
    }
    return items;
  }, [quoteState, deviceName]);

  const metricLabel = useMemo(() => {
    const { category: cat, serviceId, hours, qty, videoQty, selectionMode, commercialMode, mesversarioPlan } = quoteState;
    if (cat === 'custom') return 'Sob medida';
    if (cat === 'video_production') {
      const parts: string[] = [];
      if (qty > 0) parts.push(`${qty} fotos`);
      if ((quoteState.camCapHours || 0) > 0) parts.push(`Câmera ${quoteState.camCapHours}h`);
      if ((quoteState.mobileCapHours || 0) > 0) parts.push(`Celular ${quoteState.mobileCapHours}h`);
      if ((quoteState.edit30sQty || 0) > 0) parts.push(`${quoteState.edit30sQty} edição(ões) 30s`);
      if ((quoteState.edit1minQty || 0) > 0) parts.push(`${quoteState.edit1minQty} edição(ões) 1min`);
      if ((quoteState.droneQty || 0) > 0) parts.push(`Drone ${quoteState.droneQty} bateria(s)`);
      return `${quoteState.projectType === 'commercial' ? 'Empresa (PJ)' : 'Pessoal'} • ${parts.join(' • ') || 'Itens personalizados'}`;
    }
    if (cat === 'social' && serviceId === 'mesversario') {
      const plan = mesversarioPlan === 'annual' ? 'Pacote Anual (10x de R$ 300/mês)' : 'Avulso (10 fotos digitais)';
      const loc = commercialMode === 'studio' ? 'Estúdio (Frete Isento)' : 'Externo (Frete à parte)';
      return `${plan} • ${loc}`;
    }
    if (selectionMode === 'duration') {
      if (cat === 'studio' && serviceId === 'studio_video') {
        return hours > 2 ? `${hours}h de Gravação no Estúdio (2h + ${hours - 2}h extras)` : `${hours}h de Gravação no Estúdio`;
      }
      if (cat === 'wedding') {
        const base = serviceId === 'wedding_essence' ? `2h de Cobertura (1 Vídeo ${deviceName} Incluso)` : '2h de Cobertura Base';
        return hours > 2 ? `${base} + ${hours - 2}h Extras` : base;
      }
      const baseH = serviceId === 'graduation' ? 4 : 2;
      return hours > baseH ? `${hours}h de Cobertura (${baseH}h + ${hours - baseH}h extras)` : `${hours}h de Cobertura`;
    }
    if (serviceId === 'comm_combo') return `${qty} Fotos + ${videoQty} Vídeo${videoQty > 1 ? 's' : ''} (${deviceName})`;
    if (serviceId === 'comm_video' || serviceId === 'social_video') return `${qty} Vídeo${qty > 1 ? 's' : ''} (${deviceName})`;
    if (cat === 'commercial') return `${qty} Fotos${commercialMode === 'studio' ? ' • Estúdio' : ''}`;
    if (cat === 'social') return `${qty} Fotos (Mínimo 8)`;
    if (serviceId === 'studio_photo') return qty === 7 ? '7 Fotos (R$ 150)' : qty === 13 ? '13 Fotos (R$ 250)' : `${qty} Fotos`;
    return `${qty} Unidades`;
  }, [quoteState, deviceName]);

  // ------------------------------------------------------------------ AÇÕES
  const update = useCallback((patch: Partial<QuoteState>) => setQuoteState((p) => ({ ...p, ...patch })), [setQuoteState]);

  const selectItem = useCallback(
    (item: MenuItem) => {
      selectedItemRef.current = item.id;
      activeCategoryRef.current = item.categoryId;
      setSelectedItemId(item.id);
      setActiveCategory(item.categoryId);
      setQuoteState((prev) => (item.matches(prev) && prev.category ? prev : item.build(prev)));
      pushScreen('customize', item.categoryId, item.id);
    },
    [pushScreen, setQuoteState]
  );

  const openCategory = useCallback(
    (id: MenuCategoryId) => {
      activeCategoryRef.current = id;
      setActiveCategory(id);
      const items = getItemsByCategory(id);
      if (items.length === 1) {
        selectItem(items[0]);
        return;
      }
      pushScreen('packages', id, selectedItemRef.current);
    },
    [pushScreen, selectItem]
  );

  const openCategoryTab = useCallback(
    (id: MenuCategoryId) => {
      if (id === activeCategoryRef.current) return;
      const items = getItemsByCategory(id);
      activeCategoryRef.current = id;
      setActiveCategory(id);
      if (items.length === 1) {
        selectItem(items[0]);
        return;
      }
      writeHistory('replace', stackRef.current, id, selectedItemRef.current);
    },
    [selectItem, writeHistory]
  );

  const openCustomProject = useCallback(() => {
    setQuoteState((prev) => freshState(prev, { category: 'custom', serviceId: 'custom_project', selectionMode: 'quantity', qty: 0 }));
    selectedItemRef.current = null;
    setSelectedItemId(null);
    onSuccess();
    pushScreen('success', null, null);
  }, [onSuccess, pushScreen, setQuoteState]);

  const proceedAfterLocation = useCallback(() => {
    if (isQuickMode && !clientData.name) {
      setIsNameModalOpen(true);
      return;
    }
    pushScreen('summary');
  }, [clientData.name, isQuickMode, pushScreen]);

  const finishOrder = useCallback(() => {
    if (!isNoTravelCost && (!clientData.location || clientData.location.trim().length < 3)) {
      setIsMapOpen(true);
      return;
    }
    proceedAfterLocation();
  }, [clientData.location, isNoTravelCost, proceedAfterLocation]);

  const confirmName = () => {
    if (tempName.trim().length < 2) return;
    onUpdateClientData({ ...clientData, name: tempName.trim() });
    setIsNameModalOpen(false);
    pushScreen('summary');
  };

  const handleReset = useCallback(() => {
    stackRef.current = ['category'];
    activeCategoryRef.current = null;
    selectedItemRef.current = null;
    setStack(['category']);
    setDirection(-1);
    setActiveCategory(null);
    setSelectedItemId(null);
    setDistance(0);
    setPaymentMethod('Pix');
    setTempName('');
    setIsDetailsOpen(false);
    setIsMapOpen(false);
    setIsNameModalOpen(false);
    setQuoteState({ ...EMPTY_STATE });
    writeHistory('replace', ['category'], null, null);
    onResetQuote?.();
    scrollTop();
  }, [onResetQuote, setQuoteState, writeHistory]);

  const handleRemoveAddon = useCallback(
    (addonName: string) => {
      const name = addonName.toLowerCase();
      setQuoteState((prev) => {
        const next = { ...prev };
        if (name.includes('drone')) {
          next.addDrone = false;
          next.droneQty = 0;
        }
        if (name.includes('tempo real')) next.addRealTime = false;
        if (name.includes('vídeos extras')) next.videoQty = 1;
        else if (name.includes('vídeo')) next.videoQty = 0;
        if (name.includes('fotos extras')) next.qty = 10;
        if (name.includes('30s')) next.edit30sQty = 0;
        if (name.includes('1min') || name.includes('1 min')) next.edit1minQty = 0;
        if (name.includes('horas extras')) next.hours = prev.category === 'social' && prev.serviceId === 'graduation' ? 4 : 2;
        return next;
      });
    },
    [setQuoteState]
  );

  // ============================================================================
  // TELAS FINAIS (reaproveitadas)
  // ============================================================================
  if (screen === 'success') {
    return (
      <SuccessView
        onReset={handleReset}
        clientData={clientData}
        totalPrice={totalPrice}
        orderId={config.id}
        quoteDetails={{
          occasion: quoteState.category as any,
          customOccasionText: serviceLabel,
          location: isStudioEnvironment ? 'studio' : 'external',
          distance,
          paymentMethod,
          addons: activeAddons,
          serviceId: quoteState.serviceId,
          selectionMode: quoteState.selectionMode,
          hours: quoteState.hours,
          photoQty: quoteState.qty,
          videoQty: quoteState.videoQty,
          commercialMode: quoteState.commercialMode,
          videoDevice: quoteState.videoDevice,
          mesversarioPlan: quoteState.mesversarioPlan,
          edit30sQty: quoteState.edit30sQty,
          edit1minQty: quoteState.edit1minQty,
          droneQty: quoteState.droneQty,
          camCapHours: quoteState.camCapHours,
          mobileCapHours: quoteState.mobileCapHours,
          projectType: quoteState.projectType,
          priceBreakdown,
        }}
      />
    );
  }

  if (screen === 'summary') {
    return (
      <SummaryView
        clientData={clientData}
        onUpdateClientData={onUpdateClientData}
        quoteData={{ ...config, client: { ...config.client, ...clientData, projectTitle: `Project: ${clientData.name}` } }}
        totalPrice={totalPrice}
        paymentMethod={paymentMethod}
        setPaymentMethod={setPaymentMethod}
        summaryDetails={{
          serviceName: serviceLabel,
          categoryLabel: quoteState.category ? categoryLabels[quoteState.category] || '' : '',
          metricLabel,
          addons: activeAddons,
        }}
        priceBreakdown={priceBreakdown}
        onBack={() => goBackBy(1)}
        onConfirm={() => {
          onSuccess();
          pushScreen('success');
        }}
        onRemoveAddon={handleRemoveAddon}
      />
    );
  }

  // ============================================================================
  // ETAPA 1 — OCASIÃO
  // ============================================================================
  const renderCategories = () => (
    <div className="w-full max-w-5xl grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {MENU_CATEGORIES.map((c, i) => {
        const from = categoryFromPrice[c.id];
        return (
          <motion.button
            key={c.id}
            type="button"
            onClick={() => openCategory(c.id)}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.035, duration: 0.3 }}
            whileTap={{ scale: 0.97 }}
            className={cn(
              'group relative aspect-[4/5] sm:aspect-[4/3.6] rounded-3xl overflow-hidden text-left cursor-pointer bg-stone-200 dark:bg-neutral-900',
              'ring-offset-2 ring-offset-[#FAFAF9] dark:ring-offset-[#080808] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-DEFAULT',
              'shadow-[0_10px_30px_-10px_rgba(0,0,0,0.25)] hover:shadow-[0_16px_40px_-10px_rgba(220,38,38,0.35)] transition-shadow',
              activeCategory === c.id && quoteState.category && 'ring-2 ring-brand-DEFAULT'
            )}
          >
            <img
              src={c.image}
              alt=""
              loading={i < 4 ? 'eager' : 'lazy'}
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover object-[50%_28%] transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/0" />
            <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4 flex flex-col gap-1">
              <span className="font-bold text-white text-base sm:text-xl leading-tight drop-shadow">{c.title}</span>
              <span className="text-white/85 text-[11px] sm:text-xs leading-snug line-clamp-2">{c.subtitle}</span>
              <span className="mt-1.5 flex items-center justify-between gap-1.5">
                {from !== undefined ? (
                  <span className="inline-flex items-baseline gap-1 whitespace-nowrap rounded-full bg-white text-stone-900 px-2 sm:px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold shadow-sm">
                    <span className="hidden sm:inline">a partir de</span>
                    <span className="sm:hidden">desde</span>
                    <b className="font-price text-[11px] sm:text-xs">{formatPrice(from)}</b>
                  </span>
                ) : (
                  <span />
                )}
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-brand-DEFAULT text-white flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform shadow">
                  <ChevronRight size={16} className="sm:w-[18px] sm:h-[18px]" />
                </span>
              </span>
            </div>
          </motion.button>
        );
      })}

      {/* Projeto sob medida (WhatsApp) */}
      <motion.button
        type="button"
        onClick={openCustomProject}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: MENU_CATEGORIES.length * 0.035, duration: 0.3 }}
        whileTap={{ scale: 0.97 }}
        className="group relative aspect-[4/5] sm:aspect-[4/3.6] rounded-3xl border-2 border-dashed border-stone-300 dark:border-white/15 hover:border-brand-DEFAULT/60 bg-white/80 dark:bg-white/[0.02] p-4 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-DEFAULT"
      >
        <span className="w-12 h-12 rounded-2xl bg-brand-DEFAULT/10 text-brand-DEFAULT flex items-center justify-center group-hover:scale-105 transition-transform">
          <MessageCircle size={24} />
        </span>
        <span className="font-bold text-stone-900 dark:text-white text-base sm:text-lg leading-tight">Não achou?</span>
        <span className="text-xs text-stone-500 dark:text-neutral-400 leading-snug">Projeto sob medida direto com a equipe</span>
        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-brand-DEFAULT/10 text-brand-DEFAULT px-3 py-1 text-[11px] font-bold">
          Falar no WhatsApp <ChevronRight size={13} />
        </span>
      </motion.button>
    </div>
  );

  // ============================================================================
  // ETAPA 2 — PACOTES
  // ============================================================================
  const renderPackages = () => {
    const items = activeCategory ? getItemsByCategory(activeCategory) : [];
    return (
      <div className="w-full max-w-5xl flex flex-col gap-5">
        {/* Abas de ocasião (troca rápida em 1 toque, igual à barra lateral/superior do totem) */}
        <div className="-mx-4 sm:mx-0 px-4 sm:px-0 overflow-x-auto no-scrollbar">
          <div className="flex gap-2 w-max sm:w-auto sm:flex-wrap sm:justify-center">
            {MENU_CATEGORIES.map((c) => {
              const active = c.id === activeCategory;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openCategoryTab(c.id)}
                  aria-pressed={active}
                  className={cn(
                    'flex items-center gap-2 rounded-full pl-1 pr-3.5 py-1 text-sm font-semibold whitespace-nowrap border transition-all cursor-pointer',
                    active
                      ? 'bg-brand-DEFAULT border-brand-DEFAULT text-white shadow-[0_4px_16px_rgba(220,38,38,0.35)]'
                      : 'bg-white dark:bg-[#141414] border-stone-200 dark:border-white/10 text-stone-700 dark:text-neutral-300 hover:border-brand-DEFAULT/50'
                  )}
                >
                  <img src={c.image} alt="" className="w-7 h-7 rounded-full object-cover object-[50%_28%]" loading="lazy" decoding="async" />
                  {c.title}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {items.map((item, i) => {
            const price = itemPrices[item.id];
            const isSelected = selectedItemId === item.id && Boolean(quoteState.category);
            return (
              <motion.button
                key={item.id}
                type="button"
                onClick={() => selectItem(item)}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.3 }}
                whileTap={{ scale: 0.985 }}
                className={cn(
                  'group relative flex flex-col text-left rounded-3xl overflow-hidden bg-white dark:bg-[#121212] border-2 cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-DEFAULT/60',
                  isSelected
                    ? 'border-brand-DEFAULT shadow-[0_12px_34px_-10px_rgba(220,38,38,0.45)]'
                    : 'border-stone-200/90 dark:border-white/[0.08] hover:border-brand-DEFAULT/55 shadow-[0_8px_26px_-10px_rgba(0,0,0,0.12)] dark:shadow-none'
                )}
              >
                <div className="relative w-full h-40 sm:h-auto sm:aspect-[16/10] bg-stone-200 dark:bg-neutral-900 overflow-hidden shrink-0">
                  <img
                    src={item.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover object-[50%_28%] transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10 pointer-events-none" />
                  {item.badge && (
                    <span
                      className={cn(
                        'absolute top-3 left-3 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide shadow-md',
                        item.badge === 'Recomendado' || item.badge === 'Promoção' ? 'bg-brand-DEFAULT text-white' : 'bg-white text-stone-900'
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0 p-4 sm:p-5 flex flex-col">
                  <span className="font-bold text-lg sm:text-xl text-stone-900 dark:text-white leading-tight">{item.title}</span>
                  <span className="text-xs sm:text-[13px] text-stone-500 dark:text-neutral-400 mt-0.5 leading-snug">{item.tagline}</span>
                  <ul className="mt-3 space-y-1.5">
                    {item.includes.map((inc) => (
                      <li key={inc} className="flex items-start gap-2 text-[13px] text-stone-700 dark:text-neutral-300 leading-snug">
                        <Check size={15} strokeWidth={3} className="text-brand-DEFAULT shrink-0 mt-[1px]" />
                        <span>{inc}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto pt-4 flex items-end justify-between gap-3">
                    <div className="leading-none">
                      <span className="block text-[10px] uppercase tracking-wider font-semibold text-stone-500 dark:text-neutral-400 mb-1">
                        {item.priceMode === 'from' ? 'A partir de' : 'Valor do pacote'}
                      </span>
                      <span className="font-price font-extrabold text-2xl text-stone-900 dark:text-white">{formatPrice(price)}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-DEFAULT text-white px-4 py-2.5 text-sm font-bold shadow-[0_4px_14px_rgba(220,38,38,0.35)] group-hover:bg-[#B91C1C] transition-colors shrink-0">
                      {isSelected ? 'Selecionado' : 'Escolher'} <ChevronRight size={16} />
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  };

  // ============================================================================
  // ETAPA 3 — EXTRAS / PERSONALIZAÇÃO
  // ============================================================================
  const renderCustomize = () => {
    const s = quoteState;
    const cat = s.category;
    const sid = s.serviceId;
    const isMesversario = cat === 'social' && sid === 'mesversario';
    const sections: React.ReactNode[] = [];

    // --- Formato do vídeo (como escolher o tamanho/combo no totem)
    if (DEVICE_SERVICES.includes(sid) && (cat === 'wedding' || cat === 'commercial' || cat === 'social')) {
      const isEssence = sid === 'wedding_essence';
      const mobileDelta = deltaOf({ videoDevice: 'mobile' });
      const cameraDelta = deltaOf({ videoDevice: 'camera' });
      const relative = (d: number, other: number) => signedPrice(d - Math.min(mobileDelta, other));
      sections.push(
        <Section key="device" title={isEssence ? 'Como quer o vídeo incluso?' : 'Como quer o vídeo?'} hint="Toque para escolher">
          <ChoiceGroup
            name="Formato do vídeo"
            value={s.videoDevice === 'camera' ? 'camera' : 'mobile'}
            onChange={(v) => update({ videoDevice: v })}
            options={[
              {
                value: 'mobile',
                label: 'Celular',
                hint: 'Ágil, ideal para Reels e stories',
                tag: isEssence ? 'Incluso' : relative(mobileDelta, cameraDelta),
                icon: <Smartphone size={22} />,
              },
              {
                value: 'camera',
                label: 'Câmera profissional',
                hint: 'Acabamento de cinema',
                tag: isEssence ? 'Incluso' : relative(cameraDelta, mobileDelta),
                icon: <Camera size={22} />,
              },
            ]}
          />
        </Section>
      );
    }

    // --- Local (empresa ou mêsversário)
    if (cat === 'commercial' || isMesversario) {
      sections.push(
        <Section key="location" title="Onde vai ser?">
          <ChoiceGroup
            name="Local"
            value={s.commercialMode === 'studio' ? 'studio' : 'on_location'}
            onChange={(v) => update({ commercialMode: v, ...(v === 'studio' ? { addDrone: false } : {}) })}
            options={[
              {
                value: 'on_location',
                label: cat === 'commercial' ? 'Na minha empresa' : 'Na minha casa',
                hint: 'A equipe vai até você',
                tag: 'Deslocamento no final',
                icon: <MapPin size={22} />,
              },
              {
                value: 'studio',
                label: 'No Estúdio EAREC',
                hint: cat === 'commercial' ? 'Traga seus produtos' : 'Ambiente preparado',
                tag: 'Sem deslocamento',
                icon: <Building2 size={22} />,
              },
            ]}
          />
        </Section>
      );
    }

    // --- Social: por tempo ou por fotos
    const socialFlex = cat === 'social' && SOCIAL_FLEX_SERVICES.includes(sid);
    if (socialFlex) {
      const durationPrice = priceOf({ ...s, selectionMode: 'duration', hours: 2, addDrone: false, addRealTime: false, videoQty: 0 });
      const quantityPrice = priceOf({ ...s, selectionMode: 'quantity', qty: 8, addDrone: false, addRealTime: false, videoQty: 0 });
      sections.push(
        <Section key="mode" title="Como prefere contratar?">
          <ChoiceGroup
            name="Modo de contratação"
            value={s.selectionMode}
            onChange={(v) =>
              update(
                v === 'duration'
                  ? { selectionMode: 'duration', hours: Math.max(2, s.hours) }
                  : { selectionMode: 'quantity', qty: Math.max(8, s.qty) }
              )
            }
            options={[
              { value: 'duration', label: 'Por tempo', hint: 'Fotógrafo durante a festa (2h inclusas)', tag: formatPrice(durationPrice), icon: <Clock size={22} /> },
              {
                value: 'quantity',
                label: 'Por fotos',
                hint: `Pague só as fotos (mín. 8 • ${formatPrice(config.photoUnitPrice)} cada)`,
                tag: `a partir de ${formatPrice(quantityPrice)}`,
                icon: <ImageIcon size={22} />,
              },
            ]}
          />
        </Section>
      );
    }

    // --- Tempo / Quantidades incluídas no pacote
    const amountRows: React.ReactNode[] = [];
    const hoursMin = sid === 'graduation' ? 4 : 2;
    const hoursEnabled =
      cat === 'wedding' ||
      (cat === 'social' && sid === 'graduation') ||
      (socialFlex && s.selectionMode === 'duration') ||
      (cat === 'studio' && sid === 'studio_video');
    if (hoursEnabled) {
      const h = Math.max(hoursMin, s.hours);
      const unit = deltaOf({ hours: h + 1 }) - deltaOf({ hours: h });
      const extra = priceOf(s) - priceOf({ ...s, hours: hoursMin });
      amountRows.push(
        <Stepper
          key="hours"
          icon={<Clock size={20} />}
          label={cat === 'studio' ? 'Horas de gravação' : 'Horas de cobertura'}
          hint={`${hoursMin}h já inclusas • +${formatPrice(unit)} por hora extra`}
          tag={extra > 0 ? `+${formatPrice(extra)}` : 'Incluso no pacote'}
          value={h}
          unit="horas"
          canDecrease={h > hoursMin}
          canIncrease={h < 12}
          onDecrease={() => update({ hours: Math.max(hoursMin, h - 1), selectionMode: 'duration' })}
          onIncrease={() => update({ hours: Math.min(12, h + 1), selectionMode: 'duration' })}
        />
      );
    }

    const studioFreeMin = s.qty >= 8 && s.qty < 14 && s.qty !== 13 ? s.qty : 14;
    const photoCfg =
      socialFlex && s.selectionMode === 'quantity'
        ? { min: 8, max: 100, label: 'Quantidade de fotos', included: 0 }
        : cat === 'commercial' && sid === 'comm_photo'
        ? { min: 8, max: 150, label: 'Quantidade de fotos', included: 0 }
        : cat === 'commercial' && sid === 'comm_combo'
        ? { min: 10, max: 100, label: 'Fotos no combo', included: 10 }
        : cat === 'studio' && sid === 'studio_photo' && selectedItemId === 'studio_free'
        ? { min: studioFreeMin, max: 80, label: 'Quantidade de fotos', included: 0 }
        : null;
    if (photoCfg) {
      const q = Math.max(photoCfg.min, s.qty);
      const unit = priceOf({ ...s, qty: Math.max(14, photoCfg.min) + 1 }) - priceOf({ ...s, qty: Math.max(14, photoCfg.min) });
      const extra = priceOf(s) - priceOf({ ...s, qty: photoCfg.min });
      amountRows.push(
        <Stepper
          key="photos"
          icon={<ImageIcon size={20} />}
          label={photoCfg.label}
          hint={
            photoCfg.included
              ? `${photoCfg.included} inclusas • +${formatPrice(unit)} por foto extra`
              : `Mínimo ${photoCfg.min} • ${formatPrice(unit)} por foto`
          }
          tag={
            photoCfg.included
              ? extra > 0
                ? `+${formatPrice(extra)}`
                : 'Incluso no pacote'
              : formatPrice(priceOf({ ...s, addDrone: false, addRealTime: false, videoQty: cat === 'commercial' ? s.videoQty : 0 }))
          }
          value={q}
          unit="fotos"
          canDecrease={q > photoCfg.min}
          canIncrease={q < photoCfg.max}
          onDecrease={() => update({ qty: Math.max(photoCfg.min, q - 1) })}
          onIncrease={() => update({ qty: Math.min(photoCfg.max, q + 1) })}
        />
      );
    }

    const videoCfg =
      cat === 'commercial' && sid === 'comm_video'
        ? { field: 'qty' as const, min: 1, max: 20, label: 'Quantidade de vídeos', included: 0 }
        : cat === 'social' && sid === 'social_video'
        ? { field: 'qty' as const, min: 1, max: 10, label: 'Quantidade de vídeos', included: 0 }
        : cat === 'commercial' && sid === 'comm_combo'
        ? { field: 'videoQty' as const, min: 1, max: 10, label: 'Vídeos no combo', included: 1 }
        : null;
    if (videoCfg) {
      const v = Math.max(videoCfg.min, s[videoCfg.field]);
      const unit = priceOf({ ...s, [videoCfg.field]: v + 1 }) - priceOf({ ...s, [videoCfg.field]: v });
      const extra = priceOf(s) - priceOf({ ...s, [videoCfg.field]: videoCfg.min });
      amountRows.push(
        <Stepper
          key="videos"
          icon={<Film size={20} />}
          label={videoCfg.label}
          hint={videoCfg.included ? `${videoCfg.included} incluso • +${formatPrice(unit)} por vídeo extra` : `${formatPrice(unit)} por vídeo`}
          tag={videoCfg.included ? (extra > 0 ? `+${formatPrice(extra)}` : 'Incluso no pacote') : undefined}
          value={v}
          unit={v === 1 ? 'vídeo' : 'vídeos'}
          canDecrease={v > videoCfg.min}
          canIncrease={v < videoCfg.max}
          onDecrease={() => update({ [videoCfg.field]: Math.max(videoCfg.min, v - 1) } as Partial<QuoteState>)}
          onIncrease={() => update({ [videoCfg.field]: Math.min(videoCfg.max, v + 1) } as Partial<QuoteState>)}
        />
      );
    }

    if (amountRows.length) {
      sections.push(
        <Section key="amount" title="Quanto você precisa?" hint="Use − e + se quiser aumentar">
          {amountRows}
        </Section>
      );
    }

    // --- Monte o Seu (cada item começa com "+ Adicionar", exatamente como no totem)
    if (cat === 'video_production') {
      const isPJ = s.projectType === 'commercial';
      const capStepper = (field: 'camCapHours' | 'mobileCapHours', label: string, icon: React.ReactNode) => {
        const value = s[field] || 0;
        const base = priceOf({ ...s, [field]: 2 }) - priceOf({ ...s, [field]: 0 });
        const hour = priceOf({ ...s, [field]: 3 }) - priceOf({ ...s, [field]: 2 });
        const currentCost = priceOf(s) - priceOf({ ...s, [field]: 0 });
        return (
          <Stepper
            key={field}
            icon={icon}
            label={label}
            hint={`Pacote inicial de 2h (${formatPrice(base)}) • +${formatPrice(hour)}/h extra`}
            tag={value > 0 ? `+${formatPrice(currentCost)}` : undefined}
            addFromZero={2}
            addPriceLabel={`+${formatPrice(base)}`}
            onAddFromZero={() => update({ [field]: 2 } as Partial<QuoteState>)}
            value={value}
            unit="horas"
            canDecrease={value > 0}
            canIncrease={value < 12}
            onDecrease={() => update({ [field]: value <= 2 ? 0 : value - 1 } as Partial<QuoteState>)}
            onIncrease={() => update({ [field]: value < 2 ? 2 : Math.min(12, value + 1) } as Partial<QuoteState>)}
          />
        );
      };
      const unitStepper = (
        field: 'qty' | 'edit30sQty' | 'edit1minQty' | 'droneQty',
        label: string,
        unitLabel: string,
        minActive: number,
        max: number,
        icon: React.ReactNode
      ) => {
        const value = (s[field] as number | undefined) || 0;
        const unit = priceOf({ ...s, [field]: value + 1 }) - priceOf({ ...s, [field]: value });
        const firstStepCost = unit * minActive;
        const currentCost = priceOf(s) - priceOf({ ...s, [field]: 0 });
        return (
          <Stepper
            key={field}
            icon={icon}
            label={label}
            hint={minActive > 1 ? `Mínimo ${minActive} (${formatPrice(unit)} cada)` : `${formatPrice(unit)} cada`}
            tag={value > 0 ? `+${formatPrice(currentCost)}` : undefined}
            addFromZero={minActive}
            addPriceLabel={`+${formatPrice(firstStepCost)}`}
            onAddFromZero={() => update({ [field]: minActive } as Partial<QuoteState>)}
            value={value}
            unit={unitLabel}
            canDecrease={value > 0}
            canIncrease={value < max}
            onDecrease={() => update({ [field]: value <= minActive ? 0 : value - 1 } as Partial<QuoteState>)}
            onIncrease={() => update({ [field]: value < minActive ? minActive : Math.min(max, value + 1) } as Partial<QuoteState>)}
          />
        );
      };
      sections.push(
        <Section key="pf" title="Para quem é?">
          <ChoiceGroup
            name="Tipo de cliente"
            value={isPJ ? 'commercial' : 'personal'}
            onChange={(v) => update({ projectType: v })}
            options={[
              { value: 'personal', label: 'Para mim', hint: 'Projeto pessoal', tag: 'Tabela pessoal', icon: <User size={22} /> },
              { value: 'commercial', label: 'Para empresa', hint: 'CNPJ / uso comercial', tag: 'Tabela empresa', icon: <Building2 size={22} /> },
            ]}
          />
        </Section>,
        <Section key="builder" title="Escolha os itens do seu pedido" hint="Toque em + Adicionar só no que precisar">
          {unitStepper('qty', 'Fotos editadas', 'fotos', 10, 100, <ImageIcon size={20} />)}
          {capStepper('camCapHours', 'Gravação com câmera', <Video size={20} />)}
          {capStepper('mobileCapHours', 'Gravação com celular', <Smartphone size={20} />)}
          {unitStepper('edit30sQty', 'Edição de vídeo até 30s', 'vídeos', 1, 20, <Scissors size={20} />)}
          {unitStepper('edit1minQty', 'Edição de vídeo até 1 min', 'vídeos', 1, 20, <Scissors size={20} />)}
          {unitStepper('droneQty', 'Drone (bateria de ~20 min)', 'baterias', 1, 10, <Plane size={20} />)}
        </Section>
      );
    }

    // --- Extras (+R$) estilo "Quer aumentar seu combo?"
    const extras: React.ReactNode[] = [];

    // Upsell inteligente do Pack 7 -> Pack 13 no Estúdio (idêntico ao "aumentar combo" do McDonald's)
    if (cat === 'studio' && sid === 'studio_photo' && (selectedItemId === 'studio_7' || s.qty === 7)) {
      const upgradeDiff = itemPrices.studio_13 - itemPrices.studio_7;
      extras.push(
        <ExtraToggle
          key="studio-upgrade"
          active={false}
          onToggle={() => {
            selectedItemRef.current = 'studio_13';
            setSelectedItemId('studio_13');
            update({ qty: 13 });
            writeHistory('replace', stackRef.current, activeCategoryRef.current, 'studio_13');
          }}
          icon={<Sparkles size={22} />}
          label="Aumentar para o Pack 13 Fotos (+6 fotos)"
          hint="Quase o dobro de fotos com desconto promocional"
          price={`+${formatPrice(upgradeDiff)}`}
          actionLabels={{ idle: 'Aumentar', active: 'Selecionado' }}
        />
      );
    }

    const canDrone =
      cat === 'wedding' || (cat === 'social' && !isMesversario) || (cat === 'commercial' && s.commercialMode !== 'studio');
    const canRealTime =
      cat === 'wedding' || (cat === 'social' && !isMesversario && sid !== 'social_video') || cat === 'commercial' || cat === 'video_production';
    const canExtraVideo = (cat === 'wedding' || cat === 'social') && sid !== 'social_video';

    if (canDrone) {
      extras.push(
        <ExtraToggle
          key="drone"
          active={s.addDrone}
          onToggle={() => update({ addDrone: !s.addDrone })}
          icon={<Plane size={22} />}
          label="Imagens aéreas com drone"
          hint="1 bateria (cerca de 20 min de voo)"
          price={`+${formatPrice(Math.abs(deltaOf({ addDrone: !s.addDrone })))}`}
        />
      );
    }
    if (canRealTime) {
      extras.push(
        <ExtraToggle
          key="realtime"
          active={s.addRealTime}
          onToggle={() => update({ addRealTime: !s.addRealTime })}
          icon={<Zap size={22} />}
          label="Receber na hora"
          hint="Material entregue durante o próprio evento"
          price={`+${formatPrice(Math.abs(deltaOf({ addRealTime: !s.addRealTime })))}`}
        />
      );
    }
    if (canExtraVideo) {
      const isEssence = sid === 'wedding_essence';
      const unit = priceOf({ ...s, videoQty: s.videoQty + 1 }) - priceOf(s);
      const minMobilePrice = PricingEngine.getVideoUnitPrice(cat, sid, 'mobile');
      extras.push(
        <Stepper
          key="video"
          icon={<Film size={20} />}
          label={isEssence ? 'Vídeos extras' : 'Vídeo do evento'}
          hint={
            isEssence
              ? `Mesmo formato do vídeo incluso • ${formatPrice(unit)} cada`
              : s.videoQty > 0
              ? `Vídeo editado (${s.videoDevice === 'camera' ? 'Câmera' : 'Celular'}) • ${formatPrice(unit)} cada`
              : `Vídeo editado para redes sociais • a partir de ${formatPrice(minMobilePrice)}`
          }
          tag={s.videoQty > 0 ? `+${formatPrice(priceOf(s) - priceOf({ ...s, videoQty: 0 }))}` : undefined}
          addFromZero={1}
          addPriceLabel={`+${formatPrice(isEssence ? unit : minMobilePrice)}`}
          onAddFromZero={() => update({ videoQty: 1, ...(isEssence ? {} : { videoDevice: 'mobile' }) })}
          value={s.videoQty}
          unit={s.videoQty === 1 ? 'vídeo' : 'vídeos'}
          canDecrease={s.videoQty > 0}
          canIncrease={s.videoQty < 5}
          onDecrease={() => update({ videoQty: Math.max(0, s.videoQty - 1) })}
          onIncrease={() => update({ videoQty: Math.min(5, s.videoQty + 1) })}
        >
          {!isEssence && (
            <div className="grid grid-cols-2 gap-2">
              {(['mobile', 'camera'] as const).map((d) => {
                const active = (s.videoDevice === 'camera' ? 'camera' : 'mobile') === d;
                const unitPrice = PricingEngine.getVideoUnitPrice(cat, sid, d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => update({ videoDevice: d })}
                    aria-pressed={active}
                    className={cn(
                      'py-2.5 px-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border-2 cursor-pointer transition-colors',
                      active
                        ? 'bg-brand-DEFAULT text-white border-brand-DEFAULT'
                        : 'bg-white dark:bg-white/[0.04] text-stone-700 dark:text-neutral-300 border-stone-200 dark:border-white/10 hover:border-brand-DEFAULT/50'
                    )}
                  >
                    {d === 'mobile' ? <Smartphone size={14} /> : <Camera size={14} />}
                    {d === 'mobile' ? 'Celular' : 'Câmera'} • {formatPrice(unitPrice)}
                  </button>
                );
              })}
            </div>
          )}
        </Stepper>
      );
    }
    if (cat === 'studio' && sid === 'studio_video') {
      (['edit30sQty', 'edit1minQty'] as const).forEach((field) => {
        const value = s[field] || 0;
        const unit = priceOf({ ...s, [field]: value + 1 }) - priceOf({ ...s, [field]: value });
        extras.push(
          <Stepper
            key={field}
            icon={<Scissors size={20} />}
            label={field === 'edit30sQty' ? 'Edição de vídeo até 30s' : 'Edição de vídeo até 1 min'}
            hint={`${formatPrice(unit)} por vídeo editado`}
            tag={value > 0 ? `+${formatPrice(value * unit)}` : undefined}
            addFromZero={1}
            addPriceLabel={`+${formatPrice(unit)}`}
            onAddFromZero={() => update({ [field]: 1 } as Partial<QuoteState>)}
            value={value}
            unit={value === 1 ? 'vídeo' : 'vídeos'}
            canDecrease={value > 0}
            canIncrease={value < 10}
            onDecrease={() => update({ [field]: Math.max(0, value - 1) } as Partial<QuoteState>)}
            onIncrease={() => update({ [field]: Math.min(10, value + 1) } as Partial<QuoteState>)}
          />
        );
      });
    }
    if (extras.length) {
      sections.push(
        <Section key="extras" title="Quer turbinar seu pacote?" hint="Opcional — toque em + Adicionar se quiser incluir">
          {extras}
        </Section>
      );
    }

    return (
      <div className="w-full max-w-2xl flex flex-col gap-3.5">
        {/* Resumo do pacote escolhido no topo */}
        {selectedItem && (
          <div className="w-full rounded-3xl overflow-hidden border-2 border-brand-DEFAULT/70 bg-white dark:bg-[#121212] flex shadow-[0_8px_28px_-10px_rgba(220,38,38,0.25)]">
            <div className="relative w-24 sm:w-32 shrink-0 bg-stone-200 dark:bg-neutral-900">
              <img src={selectedItem.image} alt="" className="absolute inset-0 w-full h-full object-cover object-[50%_28%]" decoding="async" />
            </div>
            <div className="flex-1 min-w-0 p-3.5 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-brand-DEFAULT">{category?.title}</span>
                  <p className="font-bold text-base sm:text-lg text-stone-900 dark:text-white leading-tight">{selectedItem.title}</p>
                </div>
                <button
                  type="button"
                  onClick={changePackage}
                  className="shrink-0 rounded-full border border-stone-300 dark:border-white/15 px-3 py-1.5 text-xs font-semibold text-stone-700 dark:text-neutral-200 hover:border-brand-DEFAULT hover:text-brand-DEFAULT transition-colors cursor-pointer"
                >
                  Trocar
                </button>
              </div>
              <ul className="mt-2 grid gap-1">
                {selectedItem.includes.map((inc) => (
                  <li key={inc} className="flex items-start gap-1.5 text-xs sm:text-[13px] text-stone-600 dark:text-neutral-300 leading-snug">
                    <Check size={14} strokeWidth={3} className="text-brand-DEFAULT shrink-0 mt-[1px]" />
                    {inc}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {sections.length ? (
          sections
        ) : (
          <div className="w-full rounded-3xl border border-stone-200/90 dark:border-white/[0.08] bg-white dark:bg-[#121212] p-6 text-center">
            <p className="font-bold text-base text-stone-900 dark:text-white">Pacote pronto para enviar!</p>
            <p className="text-sm text-stone-500 dark:text-neutral-400 mt-1">
              Este pacote já vem fechado e sem taxa de deslocamento. Toque em <b>Revisar pedido</b> abaixo.
            </p>
          </div>
        )}
      </div>
    );
  };

  function changePackage() {
    const cur = stackRef.current;
    const idx = cur.lastIndexOf('packages');
    if (idx >= 0) {
      goBackBy(cur.length - 1 - idx);
    } else if (activeCategoryRef.current === 'builder') {
      goBackBy(cur.length - 1);
    } else {
      pushScreen('packages');
    }
  }

  // ============================================================================
  // CABEÇALHO, PROGRESSO E BARRA DO PEDIDO
  // ============================================================================
  const progressIndex = screen === 'category' ? 0 : screen === 'packages' ? 1 : 2;

  const jumpTo = (target: Screen) => {
    const cur = stackRef.current;
    const idx = cur.lastIndexOf(target);
    if (idx >= 0 && idx < cur.length - 1) goBackBy(cur.length - 1 - idx);
    else if (target === 'packages' && activeCategory && activeCategory !== 'builder') pushScreen('packages');
    else if (target === 'category' && cur.length > 1) goBackBy(cur.length - 1);
  };

  const isBuilderCustomize = screen === 'customize' && quoteState.category === 'video_production';

  const titles: Record<'category' | 'packages' | 'customize', { title: string; subtitle: string }> = {
    category: { title: 'O que vamos registrar?', subtitle: 'Toque em uma opção para ver os pacotes e valores' },
    packages: { title: category ? `Pacotes de ${category.title}` : 'Escolha seu pacote', subtitle: 'Toque no pacote que mais combina com você' },
    customize: isBuilderCustomize
      ? { title: 'Monte seu pacote', subtitle: 'Toque em + Adicionar nos itens que você quer incluir' }
      : { title: 'Deixe do seu jeito', subtitle: 'Os extras são opcionais. Se já estiver bom assim, toque em Revisar pedido.' },
  };
  const header = titles[screen as 'category' | 'packages' | 'customize'];

  const showOrderBar = screen === 'customize' && Boolean(quoteState.category) && quoteState.category !== 'custom';
  const canFinish = totalPrice > 0;

  return (
    <div className="relative min-h-[100dvh] bg-[#FAFAF9] dark:bg-[#080808] text-stone-900 dark:text-neutral-100 flex flex-col transition-colors duration-300">
      <div className="fixed inset-0 bg-[#FAFAF9] dark:bg-[#080808] -z-10 transition-colors duration-300" />

      {/* Faixa superior translúcida no mobile para proteger os botões fixos durante a rolagem */}
      <div className="fixed top-0 inset-x-0 h-14 bg-[#FAFAF9]/88 dark:bg-[#080808]/88 backdrop-blur-md z-[65] sm:hidden pointer-events-none" />

      {/* Voltar (mesma linha do Completo / Tema) */}
      <button
        type="button"
        onClick={() => goBackBy(1)}
        className="fixed top-3 left-3 sm:top-5 sm:left-6 md:top-6 md:left-8 z-[70] h-9 pl-2.5 pr-3.5 rounded-full bg-white/95 dark:bg-[#141414]/90 hover:bg-white dark:hover:bg-[#1c1c1c] border border-stone-200/90 dark:border-white/[0.1] hover:border-brand-DEFAULT/50 text-stone-700 dark:text-neutral-200 backdrop-blur-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_25px_rgba(0,0,0,0.6)] transition-all duration-300 flex items-center gap-1.5 text-xs font-semibold cursor-pointer select-none"
        aria-label="Voltar"
      >
        <ArrowLeft className="w-4 h-4" />
        Voltar
      </button>

      {/* Cabeçalho */}
      <header className="pt-14 sm:pt-6 md:pt-7 px-4 md:px-6 w-full max-w-5xl mx-auto flex flex-col items-center relative z-20">
        <button type="button" onClick={() => (onNavigateHome ? onNavigateHome() : onBack())} className="cursor-pointer mb-5 outline-none focus:outline-none" aria-label="Ir para o início">
          <Logo className="w-32 sm:w-40 opacity-90" />
        </button>

        {/* Progresso 1-2-3-4 clicável */}
        <ol className="flex items-center gap-1 sm:gap-2 mb-5" aria-label="Etapas do orçamento">
          {PROGRESS_STEPS.map((step, i) => {
            const done = i < progressIndex;
            const current = i === progressIndex;
            const clickable = done && !(step.screen === 'packages' && activeCategory === 'builder');
            return (
              <li key={step.screen} className="flex items-center gap-1 sm:gap-2">
                <button
                  type="button"
                  disabled={!clickable}
                  onClick={() => clickable && jumpTo(step.screen)}
                  aria-current={current ? 'step' : undefined}
                  className={cn('flex items-center gap-1.5 rounded-full transition-colors', clickable ? 'cursor-pointer hover:opacity-80' : 'cursor-default')}
                >
                  <span
                    className={cn(
                      'w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors',
                      current && 'bg-brand-DEFAULT text-white shadow-[0_0_0_4px_rgba(220,38,38,0.15)]',
                      done && 'bg-stone-900 dark:bg-white text-white dark:text-stone-900',
                      !current && !done && 'bg-stone-200 dark:bg-white/10 text-stone-500 dark:text-neutral-400'
                    )}
                  >
                    {done ? <Check size={14} strokeWidth={3} /> : i + 1}
                  </span>
                  <span
                    className={cn(
                      'text-xs font-semibold',
                      current ? 'inline text-stone-900 dark:text-white' : 'hidden sm:inline text-stone-500 dark:text-neutral-400'
                    )}
                  >
                    {step.label}
                  </span>
                </button>
                {i < PROGRESS_STEPS.length - 1 && (
                  <span className={cn('w-4 sm:w-8 h-[2px] rounded-full', i < progressIndex ? 'bg-stone-900 dark:bg-white' : 'bg-stone-200 dark:bg-white/10')} />
                )}
              </li>
            );
          })}
        </ol>

        <h1 className="text-2xl sm:text-3xl md:text-[2.1rem] font-serif text-stone-900 dark:text-white text-center leading-tight">{header.title}</h1>
        <p className="text-sm text-stone-500 dark:text-neutral-400 text-center mt-1.5 max-w-md">{header.subtitle}</p>
      </header>

      {/* Conteúdo da etapa */}
      <main className={cn('flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 pt-6 flex flex-col items-center', showOrderBar ? 'pb-48 sm:pb-36' : 'pb-16')}>
        <motion.div
          key={`${screen}-${screen === 'packages' ? activeCategory : ''}`}
          custom={direction}
          variants={wizardStepVariants}
          initial="enter"
          animate="center"
          className="w-full flex flex-col items-center"
        >
          {screen === 'category' && renderCategories()}
          {screen === 'packages' && renderPackages()}
          {screen === 'customize' && renderCustomize()}
        </motion.div>
      </main>

      {/* Barra "Seu pedido" (estilo bandeja do totem) */}
      {showOrderBar && (
        <div className="fixed bottom-0 inset-x-0 z-40 pointer-events-none px-3 sm:px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-6 bg-gradient-to-t from-[#FAFAF9] via-[#FAFAF9]/90 to-transparent dark:from-[#080808] dark:via-[#080808]/90">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-auto w-full max-w-2xl mx-auto rounded-3xl bg-white/95 dark:bg-[#141414]/95 backdrop-blur-2xl border border-stone-200/90 dark:border-white/[0.08] shadow-[0_16px_50px_-10px_rgba(0,0,0,0.25)] dark:shadow-[0_16px_50px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            <AnimatePresence initial={false}>
              {isDetailsOpen && priceBreakdown.length > 0 && (
                <motion.div
                  key="details"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22 }}
                  className="overflow-hidden border-b border-stone-200/80 dark:border-white/[0.06]"
                >
                  <ul className="px-4 sm:px-5 pt-4 pb-3 space-y-1.5 max-h-[38vh] overflow-y-auto">
                    {priceBreakdown.map((line, idx) => (
                      <li key={`${line.label}-${idx}`} className="flex items-start justify-between gap-3 text-[13px]">
                        <span className="text-stone-600 dark:text-neutral-300">{line.label}</span>
                        <span className="font-price font-semibold text-stone-900 dark:text-white shrink-0">{formatCurrency(line.value)}</span>
                      </li>
                    ))}
                    {!isNoTravelCost && (
                      <li className="flex items-start justify-between gap-3 text-[13px] text-stone-500 dark:text-neutral-400">
                        <span>Deslocamento</span>
                        <span className="shrink-0">calculado na revisão</span>
                      </li>
                    )}
                  </ul>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={() => priceBreakdown.length > 0 && setIsDetailsOpen((v) => !v)}
                aria-expanded={isDetailsOpen}
                className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
              >
                {selectedItem && (
                  <img
                    src={selectedItem.image}
                    alt=""
                    className="w-11 h-11 rounded-xl object-cover object-[50%_28%] shrink-0 hidden min-[360px]:block"
                    decoding="async"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider font-bold text-stone-500 dark:text-neutral-400">
                    {priceBreakdown.length > 0 ? 'Ver itens do pedido' : 'Seu pedido'}
                    {priceBreakdown.length > 0 && <ChevronDown size={13} className={cn('transition-transform', isDetailsOpen ? 'rotate-180' : '')} />}
                  </span>
                  <span className="block font-semibold text-sm text-stone-900 dark:text-white truncate">{selectedItem?.title || serviceLabel}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="block text-[10px] uppercase tracking-wider font-bold text-stone-500 dark:text-neutral-400">Total estimado</span>
                  <AnimatedPrice value={totalPrice} className="text-xl sm:text-2xl font-extrabold text-stone-900 dark:text-white" />
                </div>
              </button>
              <button
                type="button"
                onClick={finishOrder}
                disabled={!canFinish}
                className="w-full sm:w-auto shrink-0 h-12 sm:h-14 px-6 sm:px-7 rounded-2xl bg-brand-DEFAULT hover:bg-[#B91C1C] text-white font-bold text-base flex items-center justify-center gap-2 shadow-[0_8px_25px_rgba(220,38,38,0.4)] transition-colors cursor-pointer disabled:bg-stone-300 dark:disabled:bg-white/10 disabled:text-stone-500 disabled:shadow-none disabled:cursor-not-allowed"
              >
                {canFinish ? 'Revisar pedido' : 'Adicione 1 item'}
                <ChevronRight size={20} />
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Modal de localização (com opção rápida caso o cliente ainda não tenha local definido) */}
      <React.Suspense fallback={null}>
        {isMapOpen && (
          <LocationMapModal
            isOpen={isMapOpen}
            onClose={() => setIsMapOpen(false)}
            onSkip={() => {
              setIsMapOpen(false);
              proceedAfterLocation();
            }}
            onSelectLocation={(address) => {
              onUpdateClientData({ ...clientData, location: address });
              setIsMapOpen(false);
              proceedAfterLocation();
            }}
            initialAddress={clientData.location}
          />
        )}
      </React.Suspense>

      {/* Modal de nome */}
      <AnimatePresence>
        {isNameModalOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-6">
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="absolute inset-0 bg-stone-950/60 dark:bg-neutral-950/90 backdrop-blur-md"
              onClick={() => setIsNameModalOpen(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              role="dialog"
              aria-modal="true"
              aria-labelledby="guided-name-title"
              className="relative bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-stone-200/90 dark:border-white/10 p-6 sm:p-8 rounded-3xl w-full max-w-sm shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setIsNameModalOpen(false)}
                className="absolute top-5 right-5 text-stone-400 hover:text-stone-900 dark:text-neutral-500 dark:hover:text-white transition-colors"
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
              <div className="mb-5 flex justify-center">
                <div className="p-4 bg-brand-DEFAULT/10 rounded-full text-brand-DEFAULT">
                  <User size={34} strokeWidth={1.5} />
                </div>
              </div>
              <h3 id="guided-name-title" className="text-2xl text-stone-900 dark:text-white font-serif text-center mb-1">
                Como podemos te chamar?
              </h3>
              <p className="text-sm text-center text-stone-500 dark:text-neutral-400">Para colocar seu nome no orçamento</p>
              <div className="space-y-4 mt-6">
                <input
                  type="text"
                  placeholder="Seu nome"
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  autoFocus
                  autoComplete="given-name"
                  className="w-full bg-stone-100 dark:bg-black/40 border border-stone-200/90 dark:border-white/10 rounded-2xl px-5 py-4 text-stone-900 dark:text-white placeholder-stone-400 focus:border-brand-DEFAULT outline-none text-lg text-center"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') confirmName();
                  }}
                />
                <Button className="w-full py-4 text-lg" onClick={confirmName} disabled={tempName.trim().length < 2}>
                  Ver resumo
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GuidedQuoteView;

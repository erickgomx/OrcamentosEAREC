// ============================================================================
// EAREC AUDIOVISUAL - FLUXO GUIADO BINÁRIO (GuidedQuoteView.tsx)
// ============================================================================
// Regra de ouro: no máximo 2 opções por tela, visual minimalista e direto.
// Reaproveita 100% do PricingEngine, StickyFooter, LocationMapModal,
// SummaryView e SuccessView.
// ============================================================================

import React, { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Baby,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  Check,
  Church,
  Clock,
  Film,
  GraduationCap,
  Heart,
  Image as ImageIcon,
  Layers,
  MapPin,
  MessageCircle,
  Minus,
  PartyPopper,
  Plane,
  Plus,
  Smartphone,
  Sparkles,
  User,
  Video,
  X,
  Zap,
} from 'lucide-react';
import { ClientData, QuoteData, QuoteState, PricingContext, ServiceCategory, ServiceId } from '../types';
import { AppConfig } from '../config/AppConfig';
import { PricingEngine } from '../core/PricingEngine';
import { LocationService } from '../services/LocationService';
import { cn, formatCurrency } from '../lib/utils';
import { backdropVariants, modalVariants, wizardStepVariants } from '../lib/animations';
import Logo from '../components/ui/Logo';
import Button from '../components/ui/Button';
import StickyFooter from '../components/quote/StickyFooter';
import SummaryView from './SummaryView';
import SuccessView from './SuccessView';
import {
  getStepTitle,
  getVideoAddonUnitPrice,
  GuidedOption,
  GuidedStepId,
  SOCIAL_SERVICE_SUMMARIES,
} from '../data/guidedFlowConfig';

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
  isQuickMode?: boolean;
}

const STEP_CONTINUE_FOOTER: GuidedStepId[] = [
  'wedding_duration',
  'social_video_qty',
  'social_duration',
  'social_photo_qty',
  'commercial_qty',
  'studio_photo_pack',
  'studio_video_duration',
  'production_builder',
  'addons',
];

const GuidedQuoteView: React.FC<GuidedQuoteViewProps> = ({
  clientData,
  onUpdateClientData,
  config,
  quoteState,
  setQuoteState,
  onBack,
  onNavigateHome,
  onSwitchToFull,
  onSuccess,
  isQuickMode = true,
}) => {
  const [viewState, setViewState] = useState<'config' | 'summary' | 'success'>('config');
  const [history, setHistory] = useState<GuidedStepId[]>(['category_group']);
  const [direction, setDirection] = useState<number>(1);
  const [paymentMethod, setPaymentMethod] = useState<string>('Pix');
  const [distance, setDistance] = useState<number>(0);
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isNameModalOpen, setIsNameModalOpen] = useState(false);
  const [tempName, setTempName] = useState('');

  const lastNavTimeRef = useRef(0);
  const currentStep = history[history.length - 1];
  const stepMeta = getStepTitle(currentStep, quoteState);

  const pushStep = useCallback((next: GuidedStepId) => {
    const now = Date.now();
    if (now - lastNavTimeRef.current < 180) return;
    lastNavTimeRef.current = now;
    setDirection(1);
    setHistory((prev) => (prev[prev.length - 1] === next ? prev : [...prev, next]));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const popStep = useCallback(() => {
    const now = Date.now();
    if (now - lastNavTimeRef.current < 180) return;
    lastNavTimeRef.current = now;
    if (history.length > 1) {
      setDirection(-1);
      setHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      onBack();
    }
  }, [history.length, onBack]);

  // Distância em tempo real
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

  // Cálculo via PricingEngine
  const { totalPrice, priceBreakdown } = useMemo(() => {
    const context: PricingContext = {
      pricePerKm: config.pricePerKm,
      photoUnitPrice: config.photoUnitPrice,
      videoUnitPrice: config.videoUnitPrice,
      distance,
      isQuickMode,
      includeFreight: viewState === 'summary' || viewState === 'success',
    };
    const result = PricingEngine.calculate(quoteState, context);
    return { totalPrice: result.totalPrice, priceBreakdown: result.breakdown };
  }, [quoteState, config, distance, isQuickMode, viewState]);

  const quoteData: QuoteData = useMemo(
    () => ({
      ...config,
      client: { ...config.client, ...clientData, projectTitle: `Project: ${clientData.name}` },
    }),
    [clientData, config]
  );

  const categoryLabels: Record<string, string> = {
    video_production: 'Monte seu Pacote',
    wedding: 'Casamento',
    social: 'Social',
    commercial: 'Comercial',
    studio: 'Estúdio',
    custom: 'Personalizado',
  };

  const serviceLabel = quoteState.category
    ? quoteState.category === 'commercial' && quoteState.serviceId === 'comm_video'
      ? `Comércio (Vídeo ${quoteState.videoDevice === 'camera' ? 'Câmera' : 'Mobile'})`
      : quoteState.category === 'commercial' && quoteState.serviceId === 'comm_combo'
      ? `Pacote Comercial (${quoteState.videoDevice === 'camera' ? 'Câmera' : 'Mobile'})`
      : quoteState.category === 'social' && quoteState.serviceId === 'social_video'
      ? `Vídeo Social (${quoteState.videoDevice === 'camera' ? 'Câmera' : 'Mobile'})`
      : quoteState.category === 'wedding' && quoteState.serviceId === 'wedding_essence'
      ? `Pacote Mais Essência (${quoteState.videoDevice === 'camera' ? 'Câmera' : 'Mobile'})`
      : AppConfig.getServiceLabel(quoteState.category, quoteState.serviceId)
    : '';

  const activeAddons = useMemo(() => {
    const items: string[] = [];
    if (quoteState.selectionMode === 'duration') {
      const baseH = quoteState.category === 'social' && quoteState.serviceId === 'graduation' ? 4 : 2;
      if (quoteState.hours > baseH) items.push(`Horas Extras (+${quoteState.hours - baseH}h)`);
    }
    if (quoteState.addDrone && ['wedding', 'social', 'commercial'].includes(quoteState.category || '')) {
      items.push('Drone (Aéreo)');
    }
    if (quoteState.addRealTime) items.push('Fotos em Tempo Real');
    if (
      (quoteState.category === 'social' || quoteState.category === 'wedding') &&
      quoteState.serviceId !== 'social_video' &&
      quoteState.videoQty > 0
    ) {
      const isEssence = quoteState.category === 'wedding' && quoteState.serviceId === 'wedding_essence';
      items.push(
        `${isEssence ? 'Vídeo Extra' : 'Vídeo'} (${quoteState.videoDevice === 'camera' ? 'Câmera' : 'Mobile'}) x${quoteState.videoQty}`
      );
    }
    if (quoteState.category === 'commercial' && quoteState.serviceId === 'comm_combo') {
      if (quoteState.qty > 10) items.push(`Fotos Extras (+${quoteState.qty - 10})`);
      if (quoteState.videoQty > 1) {
        items.push(`Vídeos Extras (${quoteState.videoDevice === 'camera' ? 'Câmera' : 'Mobile'}) x${quoteState.videoQty - 1}`);
      }
    }
    if (quoteState.category === 'studio' && quoteState.serviceId === 'studio_video') {
      if ((quoteState.edit30sQty || 0) > 0) items.push(`Edição 30s x${quoteState.edit30sQty}`);
      if ((quoteState.edit1minQty || 0) > 0) items.push(`Edição 1min x${quoteState.edit1minQty}`);
    }
    return items;
  }, [quoteState]);

  const metricLabel = useMemo(() => {
    const { category, serviceId, hours, qty, videoQty, selectionMode, commercialMode, videoDevice, mesversarioPlan } = quoteState;
    if (category === 'custom') return 'Sob medida';
    if (selectionMode === 'duration') {
      if (category === 'studio' && serviceId === 'studio_video') {
        return hours > 2 ? `${hours}h de Gravação no Estúdio (2h + ${hours - 2}h extras)` : `${hours}h de Gravação no Estúdio`;
      }
      if (category === 'wedding') {
        const base = serviceId === 'wedding_essence' ? '2h de Cobertura (1 Vídeo Incluso)' : '2h de Cobertura Base';
        return hours > 2 ? `${base} + ${hours - 2}h Extras` : base;
      }
      if (category === 'social' && serviceId === 'mesversario') {
        const plan = mesversarioPlan === 'annual' ? 'Pacote Anual (10x de R$ 300/mês)' : 'Avulso (10 fotos digitais)';
        const loc = commercialMode === 'studio' ? 'Estúdio (Frete Isento)' : 'Externo (Frete à parte)';
        return `${plan} • ${loc}`;
      }
      const baseH = serviceId === 'graduation' ? 4 : 2;
      return hours > baseH ? `${hours}h de Cobertura (${baseH}h + ${hours - baseH}h extras)` : `${hours}h de Cobertura`;
    }
    if (serviceId === 'comm_combo') return `${qty} Fotos + ${videoQty} Vídeo${videoQty > 1 ? 's' : ''} (${videoDevice === 'camera' ? 'Câmera' : 'Mobile'})`;
    if (serviceId === 'comm_video' || serviceId === 'social_video') return `${qty} Vídeo${qty > 1 ? 's' : ''} (${videoDevice === 'camera' ? 'Câmera' : 'Mobile'})`;
    if (category === 'social' && serviceId === 'mesversario') {
      const plan = mesversarioPlan === 'annual' ? 'Pacote Anual (10x de R$ 300/mês)' : 'Avulso (10 fotos digitais)';
      const loc = commercialMode === 'studio' ? 'Estúdio (Frete Isento)' : 'Externo (Frete à parte)';
      return `${plan} • ${loc}`;
    }
    if (category === 'social') return `${qty} Fotos (Mínimo 8)`;
    if (serviceId === 'studio_photo') return qty === 7 ? '7 Fotos (R$ 150)' : qty === 13 ? '13 Fotos (R$ 250)' : `${qty} Fotos`;
    return `${qty} Unidades`;
  }, [quoteState]);

  const setCategoryBase = useCallback(
    (category: ServiceCategory, serviceId: ServiceId, selectionMode: 'duration' | 'quantity' = 'duration', qty = 8) => {
      setQuoteState((prev) => ({
        ...prev,
        category,
        serviceId,
        selectionMode,
        hours: serviceId === 'graduation' ? 4 : 2,
        qty,
        videoQty: 0,
        addDrone: false,
        droneQty: 0,
        addRealTime: false,
        camCapHours: 0,
        mobileCapHours: 0,
        edit30sQty: 0,
        edit1minQty: 0,
        commercialMode: category === 'commercial' ? 'on_location' : prev.commercialMode,
      }));
    },
    [setQuoteState]
  );

  const selectSocialService = (id: ServiceId) => {
    setQuoteState((prev) => ({
      ...prev,
      category: 'social',
      serviceId: id,
      hours: id === 'graduation' ? 4 : 2,
      qty: id === 'social_video' ? 1 : 8,
      videoQty: 0,
      selectionMode: id === 'social_video' ? 'quantity' : 'duration',
      commercialMode: id === 'mesversario' ? 'studio' : prev.commercialMode,
      mesversarioPlan: id === 'mesversario' ? 'single' : prev.mesversarioPlan,
    }));

    if (id === 'mesversario') return pushStep('social_mesversario_plan');
    if (id === 'social_video') return pushStep('social_video_device');
    if (id === 'graduation') return pushStep('social_duration');
    return pushStep('social_mode');
  };

  const goToSummaryWithChecks = useCallback(() => {
    if (quoteState.category === 'custom') {
      onSuccess();
      setViewState('success');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const isNoTravelCost =
      quoteState.category === 'studio' ||
      quoteState.serviceId === 'edit_only' ||
      (quoteState.category === 'commercial' && quoteState.commercialMode === 'studio') ||
      (quoteState.category === 'social' && quoteState.serviceId === 'mesversario' && quoteState.commercialMode === 'studio');

    if (!isNoTravelCost && (!clientData.location || clientData.location.trim().length < 3)) {
      setIsMapOpen(true);
      return;
    }

    if (isQuickMode && !clientData.name) {
      setIsNameModalOpen(true);
      return;
    }

    setViewState('summary');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [quoteState, clientData, isQuickMode, onSuccess]);

  const handleContinueFromFooter = () => {
    switch (currentStep) {
      case 'wedding_duration':
      case 'social_video_qty':
      case 'social_duration':
      case 'social_photo_qty':
      case 'commercial_qty':
      case 'studio_video_duration':
      case 'production_builder':
        pushStep('addons');
        break;
      case 'studio_photo_pack':
      case 'addons':
        goToSummaryWithChecks();
        break;
    }
  };

  const handleReset = useCallback(() => {
    setHistory(['category_group']);
    setDirection(-1);
    setDistance(0);
    setPaymentMethod('Pix');
    setTempName('');
    setIsMapOpen(false);
    setIsNameModalOpen(false);
    setQuoteState({
      category: null,
      serviceId: 'wedding_base',
      hours: 2,
      qty: 10,
      videoQty: 0,
      addDrone: false,
      droneQty: 0,
      addRealTime: false,
      selectionMode: 'duration',
      projectType: 'personal',
      videoDevice: 'mobile',
    });
    setViewState('config');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [setQuoteState]);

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
        if (name.includes('vídeo social') || name.includes('vídeo casamento') || name.includes('vídeo (')) next.videoQty = 0;
        if (name.includes('fotos extras')) next.qty = 10;
        if (name.includes('vídeos extras')) next.videoQty = 1;
        if (name.includes('30s')) next.edit30sQty = 0;
        if (name.includes('1min') || name.includes('1 min')) next.edit1minQty = 0;
        if (name.includes('horas extras')) next.hours = prev.category === 'social' && prev.serviceId === 'graduation' ? 4 : 2;
        return next;
      });
    },
    [setQuoteState]
  );

  // Mapa de ícones que combinam com cada opção do fluxo guiado
  const getOptionIcon = (value: string) => {
    const map: Record<string, React.ReactNode> = {
      // Grupos principais
      personal: <Heart size={24} />,
      business: <Briefcase size={24} />,
      event: <PartyPopper size={24} />,
      studio: <Camera size={24} />,
      wedding: <Heart size={24} />,
      social: <PartyPopper size={24} />,
      commercial: <Building2 size={24} />,
      custom: <Sparkles size={24} />,
      modular: <Layers size={24} />,
      consult: <MessageCircle size={24} />,
      // Casamento
      ceremony: <Church size={24} />,
      complete: <Sparkles size={24} />,
      wedding_civil: <Heart size={24} />,
      wedding_base: <Church size={24} />,
      photos: <ImageIcon size={24} />,
      wedding_essence: <Film size={24} />,
      wedding_classic: <Camera size={24} />,
      wedding_romance: <Heart size={24} />,
      // Social
      parties: <PartyPopper size={24} />,
      specials: <Sparkles size={24} />,
      bday15: <PartyPopper size={24} />,
      chafesta: <Sparkles size={24} />,
      birthday: <PartyPopper size={24} />,
      fifteen_group: <Sparkles size={24} />,
      fifteen: <Sparkles size={24} />,
      fifteen_reduced: <Sparkles size={24} />,
      cha_revelacao: <Baby size={24} />,
      festa_evento: <PartyPopper size={24} />,
      social_party: <PartyPopper size={24} />,
      social_event: <Calendar size={24} />,
      mes_rel: <Baby size={24} />,
      grad_vid: <GraduationCap size={24} />,
      mesversario: <Baby size={24} />,
      baptism: <Church size={24} />,
      graduation: <GraduationCap size={24} />,
      social_video: <Video size={24} />,
      single: <ImageIcon size={24} />,
      annual: <Calendar size={24} />,
      // Local / Dispositivo / Modo
      on_location: <MapPin size={24} />,
      mobile: <Smartphone size={24} />,
      camera: <Camera size={24} />,
      duration: <Clock size={24} />,
      quantity: <ImageIcon size={24} />,
      // Comercial
      comm_photo: <ImageIcon size={24} />,
      comm_video: <Video size={24} />,
      comm_combo: <Layers size={24} />,
      // Estúdio
      studio_photo: <Camera size={24} />,
      studio_video: <Video size={24} />,
      '7': <ImageIcon size={24} />,
      '13': <Sparkles size={24} />,
    };
    return map[value] || <Sparkles size={24} />;
  };

  // Renderizador responsivo: sempre 2 opções lado a lado (empilha no mobile) com ícones
  const renderPair = <T extends string>(options: [GuidedOption<T>, GuidedOption<T>], onSelect: (val: T) => void) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 w-full max-w-xl">
      {options.map((opt) => (
        <motion.button
          key={opt.value}
          type="button"
          whileHover={{ scale: 1.02, y: -2 }}
          whileTap={{ scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          onClick={() => onSelect(opt.value)}
          className="w-full h-full cursor-pointer group rounded-2xl border border-stone-200/90 dark:border-white/[0.08] hover:border-brand-DEFAULT/55 bg-white/95 dark:bg-[#121212]/90 shadow-[0_8px_28px_-6px_rgba(0,0,0,0.06)] dark:shadow-[0_10px_35px_rgba(0,0,0,0.6)] hover:shadow-[0_12px_32px_-6px_rgba(220,38,38,0.22)] transition-all duration-200 p-5 sm:p-6 flex sm:flex-col items-center sm:text-center gap-4"
        >
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-brand-DEFAULT/10 border border-brand-DEFAULT/20 text-brand-DEFAULT flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-brand-DEFAULT/15 transition-all duration-300">
            {getOptionIcon(opt.value)}
          </div>
          <div className="flex-1 text-left sm:text-center min-w-0">
            <div className="font-sans font-semibold text-base sm:text-lg text-stone-900 dark:text-neutral-100 group-hover:text-brand-DEFAULT transition-colors leading-tight">
              {opt.label}
            </div>
            <div className="text-xs sm:text-sm text-stone-500 dark:text-neutral-400 mt-1">
              {opt.subtitle}
            </div>
            {opt.priceHint && (
              <div className="text-xs font-price font-bold text-brand-DEFAULT mt-2">
                {opt.priceHint}
              </div>
            )}
          </div>
          <ArrowRight size={18} className="sm:hidden text-stone-400 dark:text-neutral-500 group-hover:text-brand-DEFAULT shrink-0" />
        </motion.button>
      ))}
    </div>
  );

  const renderCounter = (
    label: string,
    subtitle: string,
    value: number,
    min: number,
    max: number,
    onChange: (next: number) => void,
    unitLabel?: string,
    priceHint?: string
  ) => (
    <div className="w-full max-w-md bg-white/95 dark:bg-[#121212]/90 border border-stone-200/90 dark:border-white/[0.08] rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 shadow-sm">
      <div className="min-w-0 text-left">
        <p className="font-semibold text-stone-900 dark:text-white text-sm sm:text-base">{label}</p>
        <p className="text-xs text-stone-500 dark:text-neutral-400 mt-0.5">{subtitle}</p>
        {priceHint && <p className="text-xs font-price font-bold text-brand-DEFAULT mt-1">{priceHint}</p>}
      </div>
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="w-9 h-9 rounded-full border border-stone-300 dark:border-white/15 flex items-center justify-center text-stone-700 dark:text-neutral-200 hover:border-brand-DEFAULT disabled:opacity-35 transition-colors cursor-pointer"
        >
          <Minus size={15} />
        </button>
        <div className="min-w-[3rem] text-center">
          <span className="text-lg font-price font-bold text-stone-900 dark:text-white">{value}</span>
          {unitLabel && <span className="text-[11px] text-stone-500 dark:text-neutral-400 ml-0.5">{unitLabel}</span>}
        </div>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          className="w-9 h-9 rounded-full border border-stone-300 dark:border-white/15 flex items-center justify-center text-stone-700 dark:text-neutral-200 hover:border-brand-DEFAULT disabled:opacity-35 transition-colors cursor-pointer"
        >
          <Plus size={15} />
        </button>
      </div>
    </div>
  );

  const renderStepContent = () => {
    switch (currentStep) {
      case 'category_group':
        return renderPair(
          [
            { value: 'personal', label: 'Eventos ou Estúdio', subtitle: 'Casamento, festa, 15 anos ou ensaio' },
            { value: 'business', label: 'Empresa ou Sob Medida', subtitle: 'Comercial, modular ou projeto único' },
          ],
          (v) => pushStep(v === 'personal' ? 'personal_group' : 'business_group')
        );

      case 'personal_group':
        return renderPair(
          [
            { value: 'event', label: 'Casamento ou Festa', subtitle: 'Cobertura no local do evento' },
            { value: 'studio', label: 'Estúdio EAREC', subtitle: 'Foto ou vídeo com frete isento', priceHint: 'A partir de R$ 150' },
          ],
          (v) => {
            if (v === 'event') return pushStep('event_group');
            setCategoryBase('studio', 'studio_photo', 'quantity', 7);
            pushStep('studio_type');
          }
        );

      case 'event_group':
        return renderPair(
          [
            { value: 'wedding', label: 'Casamento', subtitle: 'Civil, cerimônia ou pacote completo', priceHint: `Desde R$ ${AppConfig.PRICING_TABLE.wedding.wedding_civil.base}` },
            { value: 'social', label: 'Evento Social', subtitle: 'Aniversário, 15 anos, chá, formatura...', priceHint: `Desde R$ ${AppConfig.PRICING_TABLE.social.mesversario.base}` },
          ],
          (v) => {
            if (v === 'wedding') {
              setCategoryBase('wedding', 'wedding_base', 'duration', 8);
              pushStep('wedding_scope');
            } else {
              setCategoryBase('social', 'birthday', 'duration', 8);
              pushStep('social_group');
            }
          }
        );

      case 'business_group':
        return renderPair(
          [
            { value: 'commercial', label: 'Comercial / Marca', subtitle: 'Fotos, vídeos ou combo para empresas', priceHint: 'Desde R$ 160' },
            { value: 'custom', label: 'Sob Medida', subtitle: 'Monte por itens ou fale com a equipe' },
          ],
          (v) => {
            if (v === 'commercial') {
              setCategoryBase('commercial', 'comm_photo', 'quantity', 8);
              pushStep('commercial_service');
            } else {
              pushStep('custom_group');
            }
          }
        );

      case 'custom_group':
        return renderPair(
          [
            { value: 'modular', label: 'Monte seu Pacote', subtitle: 'Escolha horas, fotos, drone e edições' },
            { value: 'consult', label: 'Projeto Personalizado', subtitle: 'Converse direto no WhatsApp', priceHint: 'Sob consulta' },
          ],
          (v) => {
            if (v === 'modular') {
              setCategoryBase('video_production', 'custom_bundle', 'quantity', 0);
              pushStep('production_type');
            } else {
              setCategoryBase('custom', 'custom_project', 'quantity', 0);
              onSuccess();
              setViewState('success');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }
        );

      // --- CASAMENTO ---
      case 'wedding_scope':
        return renderPair(
          [
            { value: 'ceremony', label: 'Só Cerimônia', subtitle: 'Civil ou religiosa', priceHint: 'Desde R$ 350' },
            { value: 'complete', label: 'Pacotes Completos', subtitle: 'Com Pré-Wedding e Making Of', priceHint: 'Desde R$ 900' },
          ],
          (v) => pushStep(v === 'ceremony' ? 'wedding_ceremony' : 'wedding_complete_tier')
        );

      case 'wedding_ceremony':
        return renderPair(
          [
            { value: 'wedding_civil', label: 'Casamento Civil', subtitle: 'Até 2h + até 13 fotos', priceHint: 'R$ 350' },
            { value: 'wedding_base', label: 'Cerimônia Base', subtitle: 'Entrega de até 80 fotos', priceHint: 'R$ 650' },
          ],
          (id) => {
            setQuoteState((p) => ({ ...p, serviceId: id, videoQty: 0, selectionMode: 'duration' }));
            pushStep('wedding_duration');
          }
        );

      case 'wedding_complete_tier':
        return renderPair(
          [
            { value: 'photos', label: 'Clássico ou Romance', subtitle: 'Pré + Cerimônia (e Making Of)', priceHint: 'Desde R$ 900' },
            { value: 'wedding_essence', label: 'Mais Essência', subtitle: 'Tudo incluso + 1 Vídeo', priceHint: 'R$ 1.750' },
          ],
          (v) => {
            if (v === 'photos') return pushStep('wedding_classic_romance');
            setQuoteState((p) => ({ ...p, serviceId: 'wedding_essence', videoQty: 0, selectionMode: 'duration' }));
            pushStep('wedding_essence_device');
          }
        );

      case 'wedding_classic_romance':
        return renderPair(
          [
            { value: 'wedding_classic', label: 'Pacote Clássico', subtitle: 'Pré (10) + Cerimônia (80)', priceHint: 'R$ 900' },
            { value: 'wedding_romance', label: 'Pacote Romance', subtitle: 'Pré + Making Of + Cerimônia', priceHint: 'R$ 1.150' },
          ],
          (id) => {
            setQuoteState((p) => ({ ...p, serviceId: id, videoQty: 0, selectionMode: 'duration' }));
            pushStep('wedding_duration');
          }
        );

      case 'wedding_essence_device':
        return renderPair(
          [
            { value: 'mobile', label: 'Vídeo Mobile', subtitle: 'Ágil para Reels e stories', priceHint: 'Incluso' },
            { value: 'camera', label: 'Vídeo com Câmera', subtitle: 'Acabamento cinematográfico', priceHint: 'Incluso' },
          ],
          (device) => {
            setQuoteState((p) => ({ ...p, videoDevice: device }));
            pushStep('wedding_duration');
          }
        );

      case 'wedding_duration':
        return renderCounter(
          'Duração da Cobertura',
          'Hora extra: +R$ 250/h',
          quoteState.hours,
          2,
          12,
          (hours) => setQuoteState((p) => ({ ...p, hours, selectionMode: 'duration' })),
          'h',
          quoteState.hours > 2 ? `+${formatCurrency((quoteState.hours - 2) * 250)}` : 'Incluso no pacote'
        );

      // --- SOCIAL ---
      case 'social_group':
        return renderPair(
          [
            { value: 'parties', label: 'Festas e Celebrações', subtitle: 'Aniversário, 15 anos, chá, festa' },
            { value: 'specials', label: 'Especiais ou Só Vídeo', subtitle: 'Mêsversário, formatura, religioso' },
          ],
          (v) => pushStep(v === 'parties' ? 'social_party_type' : 'social_special_type')
        );

      case 'social_party_type':
        return renderPair(
          [
            { value: 'bday15', label: 'Aniversário ou 15 Anos', subtitle: 'Cobertura de festas' },
            { value: 'chafesta', label: 'Chá, Festa ou Evento', subtitle: 'Chá revelação e eventos gerais' },
          ],
          (v) => pushStep(v === 'bday15' ? 'social_bday_15' : 'social_cha_festa')
        );

      case 'social_bday_15':
        return renderPair(
          [
            { value: 'birthday', ...SOCIAL_SERVICE_SUMMARIES.birthday },
            { value: 'fifteen_group', label: '15 Anos', subtitle: 'Completo ou reduzido', priceHint: 'Desde R$ 400' },
          ],
          (v) => (v === 'birthday' ? selectSocialService('birthday') : pushStep('social_15_tier'))
        );

      case 'social_15_tier':
        return renderPair(
          [
            { value: 'fifteen', ...SOCIAL_SERVICE_SUMMARIES.fifteen },
            { value: 'fifteen_reduced', ...SOCIAL_SERVICE_SUMMARIES.fifteen_reduced },
          ],
          (id) => selectSocialService(id)
        );

      case 'social_cha_festa':
        return renderPair(
          [
            { value: 'cha_revelacao', ...SOCIAL_SERVICE_SUMMARIES.cha_revelacao },
            { value: 'festa_evento', label: 'Festas ou Eventos', subtitle: '2h + Galeria digital', priceHint: 'R$ 400' },
          ],
          (v) => (v === 'cha_revelacao' ? selectSocialService('cha_revelacao') : pushStep('social_festa_evento'))
        );

      case 'social_festa_evento':
        return renderPair(
          [
            { value: 'social_party', ...SOCIAL_SERVICE_SUMMARIES.social_party },
            { value: 'social_event', ...SOCIAL_SERVICE_SUMMARIES.social_event },
          ],
          (id) => selectSocialService(id)
        );

      case 'social_special_type':
        return renderPair(
          [
            { value: 'mes_rel', label: 'Mêsversário ou Religioso', subtitle: 'Acompanhamento ou rito' },
            { value: 'grad_vid', label: 'Formatura ou Só Vídeo', subtitle: 'Colação/baile ou vídeo avulso' },
          ],
          (v) => pushStep(v === 'mes_rel' ? 'social_mes_rel' : 'social_grad_vid')
        );

      case 'social_mes_rel':
        return renderPair(
          [
            { value: 'mesversario', ...SOCIAL_SERVICE_SUMMARIES.mesversario },
            { value: 'baptism', ...SOCIAL_SERVICE_SUMMARIES.baptism },
          ],
          (id) => selectSocialService(id)
        );

      case 'social_grad_vid':
        return renderPair(
          [
            { value: 'graduation', ...SOCIAL_SERVICE_SUMMARIES.graduation },
            { value: 'social_video', ...SOCIAL_SERVICE_SUMMARIES.social_video },
          ],
          (id) => selectSocialService(id)
        );

      case 'social_mesversario_plan':
        return renderPair(
          [
            { value: 'single', label: 'Avulso', subtitle: '10 fotos digitais', priceHint: 'R$ 300' },
            { value: 'annual', label: 'Pacote Anual', subtitle: '10x de R$ 300/mês', priceHint: 'R$ 3.000' },
          ],
          (plan) => {
            setQuoteState((p) => ({ ...p, mesversarioPlan: plan }));
            pushStep('social_mesversario_location');
          }
        );

      case 'social_mesversario_location':
        return renderPair(
          [
            { value: 'studio', label: 'Estúdio EAREC', subtitle: 'Ambiente climatizado', priceHint: 'Frete isento' },
            { value: 'on_location', label: 'Local Externo', subtitle: 'Vamos até você', priceHint: 'Frete à parte' },
          ],
          (mode) => {
            setQuoteState((p) => ({ ...p, commercialMode: mode }));
            pushStep('addons');
          }
        );

      case 'social_video_device':
      case 'commercial_video_device': {
        const isCommercial = quoteState.category === 'commercial';
        const mobileVal = isCommercial
          ? quoteState.serviceId === 'comm_combo'
            ? AppConfig.PRICING_TABLE.commercial.comm_combo.videoBaseMobile
            : AppConfig.PRICING_TABLE.commercial.comm_video.unitMobile
          : AppConfig.PRICING_TABLE.social.social_video.unitMobile;
        const cameraVal = isCommercial
          ? quoteState.serviceId === 'comm_combo'
            ? AppConfig.PRICING_TABLE.commercial.comm_combo.videoBaseCamera
            : AppConfig.PRICING_TABLE.commercial.comm_video.unitCamera
          : AppConfig.PRICING_TABLE.social.social_video.unitCamera;

        return renderPair(
          [
            { value: 'mobile', label: 'Mobile', subtitle: 'Ágil para Reels e TikTok', priceHint: `R$ ${mobileVal}` },
            { value: 'camera', label: 'Câmera', subtitle: 'Acabamento de cinema', priceHint: `R$ ${cameraVal}` },
          ],
          (device) => {
            setQuoteState((p) => ({ ...p, videoDevice: device }));
            pushStep(currentStep === 'social_video_device' ? 'social_video_qty' : 'commercial_qty');
          }
        );
      }

      case 'social_video_qty':
        return renderCounter(
          'Quantidade de Vídeos',
          quoteState.videoDevice === 'camera' ? 'Câmera profissional' : 'Captação Mobile',
          Math.max(1, quoteState.qty),
          1,
          10,
          (qty) => setQuoteState((p) => ({ ...p, qty, selectionMode: 'quantity' })),
          'un'
        );

      case 'social_mode':
        return renderPair(
          [
            { value: 'duration', label: 'Por Tempo', subtitle: 'Cobertura contínua (2h+)' },
            { value: 'quantity', label: 'Por Fotos', subtitle: 'Pacote enxuto (mín. 8)', priceHint: 'R$ 25/foto' },
          ],
          (mode) => {
            setQuoteState((p) => ({
              ...p,
              selectionMode: mode,
              hours: mode === 'duration' ? Math.max(2, p.hours) : p.hours,
              qty: mode === 'quantity' ? Math.max(8, p.qty) : p.qty,
            }));
            pushStep(mode === 'duration' ? 'social_duration' : 'social_photo_qty');
          }
        );

      case 'social_duration': {
        const minH = quoteState.serviceId === 'graduation' ? 4 : 2;
        return renderCounter(
          'Horas de Cobertura',
          `Hora extra: +R$ 250/h`,
          Math.max(minH, quoteState.hours),
          minH,
          12,
          (hours) => setQuoteState((p) => ({ ...p, hours, selectionMode: 'duration' })),
          'h',
          quoteState.hours > minH ? `+${formatCurrency((quoteState.hours - minH) * 250)}` : 'Base inclusa'
        );
      }

      case 'social_photo_qty':
        return renderCounter(
          'Quantidade de Fotos',
          `${formatCurrency(config.photoUnitPrice)}/foto`,
          Math.max(8, quoteState.qty),
          8,
          100,
          (qty) => setQuoteState((p) => ({ ...p, qty, selectionMode: 'quantity' })),
          'fotos'
        );

      // --- COMERCIAL ---
      case 'commercial_service':
        return renderPair(
          [
            { value: 'single', label: 'Só Foto ou Só Vídeo', subtitle: 'Escolha um formato', priceHint: 'Desde R$ 160' },
            { value: 'comm_combo', label: 'Combo Foto + Vídeo', subtitle: '10 fotos + 1 vídeo Reel', priceHint: 'Desde R$ 600' },
          ],
          (v) => {
            if (v === 'single') return pushStep('commercial_single');
            setQuoteState((p) => ({ ...p, serviceId: 'comm_combo', selectionMode: 'quantity', qty: 10, videoQty: 1 }));
            pushStep('commercial_location');
          }
        );

      case 'commercial_single':
        return renderPair(
          [
            { value: 'comm_photo', label: 'Apenas Fotos', subtitle: 'Mínimo 8 fotos', priceHint: 'R$ 20/foto' },
            { value: 'comm_video', label: 'Apenas Vídeo', subtitle: 'Reels / TikTok', priceHint: 'Desde R$ 350' },
          ],
          (id) => {
            setQuoteState((p) => ({
              ...p,
              serviceId: id,
              selectionMode: 'quantity',
              qty: id === 'comm_photo' ? 8 : 1,
              videoQty: 0,
            }));
            pushStep('commercial_location');
          }
        );

      case 'commercial_location':
        return renderPair(
          [
            { value: 'on_location', label: 'Na minha empresa', subtitle: 'Vamos até seu espaço', priceHint: 'Frete no resumo' },
            { value: 'studio', label: 'No Estúdio EAREC', subtitle: 'Traga seus produtos', priceHint: 'Frete isento' },
          ],
          (mode) => {
            setQuoteState((p) => ({ ...p, commercialMode: mode, addDrone: mode === 'studio' ? false : p.addDrone }));
            if (quoteState.serviceId === 'comm_photo') {
              pushStep('commercial_qty');
            } else {
              pushStep('commercial_video_device');
            }
          }
        );

      case 'commercial_qty':
        if (quoteState.serviceId === 'comm_combo') {
          return (
            <div className="flex flex-col items-center gap-3.5 w-full">
              {renderCounter('Fotos no Combo', '10 inclusas • +R$ 20/extra', Math.max(10, quoteState.qty), 10, 100, (qty) => setQuoteState((p) => ({ ...p, qty })), 'fotos')}
              {renderCounter('Vídeos no Combo', `1 incluso • +R$ ${quoteState.videoDevice === 'camera' ? 600 : 350}/extra`, Math.max(1, quoteState.videoQty), 1, 10, (videoQty) => setQuoteState((p) => ({ ...p, videoQty })), 'vídeos')}
            </div>
          );
        }
        if (quoteState.serviceId === 'comm_video') {
          return renderCounter('Quantidade de Vídeos', `R$ ${quoteState.videoDevice === 'camera' ? 600 : 350}/vídeo`, Math.max(1, quoteState.qty), 1, 20, (qty) => setQuoteState((p) => ({ ...p, qty })), 'vídeos');
        }
        return renderCounter('Quantidade de Fotos', 'Mín. 8 • R$ 20/foto', Math.max(8, quoteState.qty), 8, 150, (qty) => setQuoteState((p) => ({ ...p, qty })), 'fotos');

      // --- ESTÚDIO ---
      case 'studio_type':
        return renderPair(
          [
            { value: 'studio_photo', label: 'Fotos no Estúdio', subtitle: 'Ensaio profissional', priceHint: 'Desde R$ 150' },
            { value: 'studio_video', label: 'Vídeo com Câmera', subtitle: '2h de gravação', priceHint: 'R$ 350' },
          ],
          (id) => {
            setQuoteState((p) => ({
              ...p,
              serviceId: id,
              selectionMode: id === 'studio_photo' ? 'quantity' : 'duration',
              qty: id === 'studio_photo' ? 7 : p.qty,
              hours: 2,
              edit30sQty: 0,
              edit1minQty: 0,
            }));
            pushStep(id === 'studio_photo' ? 'studio_photo_pack' : 'studio_video_duration');
          }
        );

      case 'studio_photo_pack':
        return (
          <div className="flex flex-col items-center gap-4 w-full">
            {renderPair(
              [
                { value: '7', label: 'Pack 7 Fotos', subtitle: 'Valor promocional', priceHint: 'R$ 150' },
                { value: '13', label: 'Pack 13 Fotos', subtitle: 'Mais vendido', priceHint: 'R$ 250' },
              ],
              (val) => setQuoteState((p) => ({ ...p, qty: Number(val), selectionMode: 'quantity' }))
            )}
            {renderCounter('Outra quantidade', 'R$ 25 por foto', Math.max(7, quoteState.qty), 7, 80, (qty) => setQuoteState((p) => ({ ...p, qty, selectionMode: 'quantity' })), 'fotos')}
          </div>
        );

      case 'studio_video_duration':
        return renderCounter(
          'Horas de Gravação',
          'Hora extra: +R$ 175/h',
          Math.max(2, quoteState.hours),
          2,
          10,
          (hours) => setQuoteState((p) => ({ ...p, hours, selectionMode: 'duration' })),
          'h',
          quoteState.hours > 2 ? `+${formatCurrency((quoteState.hours - 2) * 175)}` : 'Base inclusa'
        );

      // --- MODULAR ---
      case 'production_type':
        return renderPair(
          [
            { value: 'personal', label: 'Projeto Pessoal', subtitle: 'Tabela padrão' },
            { value: 'commercial', label: 'Empresa / PJ', subtitle: 'Tabela corporativa' },
          ],
          (projectType) => {
            setQuoteState((p) => ({ ...p, projectType }));
            pushStep('production_builder');
          }
        );

      case 'production_builder': {
        const isPJ = quoteState.projectType === 'commercial';
        return (
          <div className="flex flex-col items-center gap-3 w-full">
            {renderCounter('Fotos', `${isPJ ? 'R$ 30' : 'R$ 25'}/un`, quoteState.qty, 0, 100, (qty) => setQuoteState((p) => ({ ...p, qty })), 'un')}
            {renderCounter('Câmera', `Base 2h (${isPJ ? 'R$ 600' : 'R$ 350'})`, quoteState.camCapHours || 0, 0, 12, (h) => setQuoteState((p) => ({ ...p, camCapHours: h === 1 ? 2 : h })), 'h')}
            {renderCounter('Celular', `Base 2h (${isPJ ? 'R$ 300' : 'R$ 200'})`, quoteState.mobileCapHours || 0, 0, 12, (h) => setQuoteState((p) => ({ ...p, mobileCapHours: h === 1 ? 2 : h })), 'h')}
            {renderCounter('Edição até 30s', `${isPJ ? 'R$ 180' : 'R$ 150'}/un`, quoteState.edit30sQty || 0, 0, 20, (q) => setQuoteState((p) => ({ ...p, edit30sQty: q })), 'un')}
            {renderCounter('Edição até 1 min', `${isPJ ? 'R$ 300' : 'R$ 250'}/un`, quoteState.edit1minQty || 0, 0, 20, (q) => setQuoteState((p) => ({ ...p, edit1minQty: q })), 'un')}
            {renderCounter('Drone', `${isPJ ? 'R$ 300' : 'R$ 250'}/bateria`, quoteState.droneQty || 0, 0, 10, (d) => setQuoteState((p) => ({ ...p, droneQty: d })), 'bat')}
          </div>
        );
      }

      // --- ADICIONAIS COMPATÍVEIS ---
      case 'addons': {
        const isCommercialStudio = quoteState.category === 'commercial' && quoteState.commercialMode === 'studio';
        const canDrone =
          !isCommercialStudio &&
          (quoteState.category === 'wedding' || quoteState.category === 'social' || quoteState.category === 'commercial');
        const canRealTime =
          quoteState.category === 'wedding' ||
          quoteState.category === 'social' ||
          quoteState.category === 'commercial' ||
          quoteState.category === 'video_production';
        const canExtraVideo =
          (quoteState.category === 'wedding' || quoteState.category === 'social') &&
          quoteState.serviceId !== 'social_video';
        const canStudioEdits = quoteState.category === 'studio' && quoteState.serviceId === 'studio_video';
        const videoUnitPrice = getVideoAddonUnitPrice(quoteState);
        const realtimePrice = quoteState.category === 'commercial' ? 300 : 600;

        return (
          <div className="flex flex-col items-center gap-3 w-full max-w-md">
            {canDrone && (
              <button
                type="button"
                onClick={() => setQuoteState((p) => ({ ...p, addDrone: !p.addDrone }))}
                className={cn(
                  'w-full px-5 py-4 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer',
                  quoteState.addDrone
                    ? 'border-brand-DEFAULT bg-brand-DEFAULT/[0.08] dark:bg-brand-DEFAULT/[0.14]'
                    : 'border-stone-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-[#121212]/90 hover:border-brand-DEFAULT/50'
                )}
              >
                <div className="flex items-center gap-3">
                  <Plane size={18} className="text-brand-DEFAULT shrink-0" />
                  <div>
                    <p className="font-semibold text-sm text-stone-900 dark:text-white">Drone (1 Bateria)</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-price font-bold text-xs text-brand-DEFAULT">+R$ 250</span>
                  <div className={cn('w-5 h-5 rounded-full border-2 flex items-center justify-center', quoteState.addDrone ? 'border-brand-DEFAULT bg-brand-DEFAULT text-white' : 'border-stone-300 dark:border-white/20 text-transparent')}>
                    <Check size={11} strokeWidth={3} />
                  </div>
                </div>
              </button>
            )}

            {canRealTime && (
              <button
                type="button"
                onClick={() => setQuoteState((p) => ({ ...p, addRealTime: !p.addRealTime }))}
                className={cn(
                  'w-full px-5 py-4 rounded-2xl border flex items-center justify-between gap-3 text-left transition-all cursor-pointer',
                  quoteState.addRealTime
                    ? 'border-brand-DEFAULT bg-brand-DEFAULT/[0.08] dark:bg-brand-DEFAULT/[0.14]'
                    : 'border-stone-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-[#121212]/90 hover:border-brand-DEFAULT/50'
                )}
              >
                <div className="flex items-center gap-3">
                  <Zap size={18} className="text-brand-DEFAULT shrink-0" />
                  <p className="font-semibold text-sm text-stone-900 dark:text-white">Receber na hora</p>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="font-price font-bold text-xs text-brand-DEFAULT">+R$ {realtimePrice}</span>
                  <div className={cn('w-5 h-5 rounded-full border-2 flex items-center justify-center', quoteState.addRealTime ? 'border-brand-DEFAULT bg-brand-DEFAULT text-white' : 'border-stone-300 dark:border-white/20 text-transparent')}>
                    <Check size={11} strokeWidth={3} />
                  </div>
                </div>
              </button>
            )}

            {canExtraVideo && (
              <div className="w-full p-4 rounded-2xl border border-stone-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-[#121212]/90 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Film size={18} className="text-brand-DEFAULT shrink-0" />
                    <div className="text-left">
                      <p className="font-semibold text-sm text-stone-900 dark:text-white">
                        {quoteState.serviceId === 'wedding_essence' ? 'Vídeos Extras' : 'Vídeo Adicional'}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-neutral-400">R$ {videoUnitPrice}/un</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setQuoteState((p) => ({ ...p, videoQty: Math.max(0, p.videoQty - 1) }))} className="w-8 h-8 rounded-full border border-stone-300 dark:border-white/15 flex items-center justify-center cursor-pointer">
                      <Minus size={14} />
                    </button>
                    <span className="w-5 text-center font-price font-bold text-sm">{quoteState.videoQty}</span>
                    <button type="button" onClick={() => setQuoteState((p) => ({ ...p, videoQty: Math.min(5, p.videoQty + 1) }))} className="w-8 h-8 rounded-full border border-stone-300 dark:border-white/15 flex items-center justify-center cursor-pointer">
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
                {quoteState.serviceId !== 'wedding_essence' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={() => setQuoteState((p) => ({ ...p, videoDevice: 'mobile' }))} className={cn('py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border cursor-pointer', quoteState.videoDevice !== 'camera' ? 'bg-brand-DEFAULT text-white border-brand-DEFAULT' : 'bg-stone-50 dark:bg-white/[0.04] text-stone-600 dark:text-neutral-300 border-stone-200 dark:border-white/10')}>
                      <Smartphone size={13} /> Mobile
                    </button>
                    <button type="button" onClick={() => setQuoteState((p) => ({ ...p, videoDevice: 'camera' }))} className={cn('py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border cursor-pointer', quoteState.videoDevice === 'camera' ? 'bg-brand-DEFAULT text-white border-brand-DEFAULT' : 'bg-stone-50 dark:bg-white/[0.04] text-stone-600 dark:text-neutral-300 border-stone-200 dark:border-white/10')}>
                      <Camera size={13} /> Câmera
                    </button>
                  </div>
                )}
              </div>
            )}

            {canStudioEdits && (
              <>
                {renderCounter('Edição até 30s', 'R$ 150/vídeo', quoteState.edit30sQty || 0, 0, 10, (q) => setQuoteState((p) => ({ ...p, edit30sQty: q })), 'un')}
                {renderCounter('Edição até 1 min', 'R$ 250/vídeo', quoteState.edit1minQty || 0, 0, 10, (q) => setQuoteState((p) => ({ ...p, edit1minQty: q })), 'un')}
              </>
            )}
          </div>
        );
      }
    }
  };

  if (viewState === 'success') {
    return (
      <SuccessView
        onReset={handleReset}
        clientData={clientData}
        totalPrice={totalPrice}
        orderId={config.id}
        quoteDetails={{
          occasion: quoteState.category as any,
          customOccasionText: serviceLabel,
          location: quoteState.category === 'studio' ? 'studio' : 'external',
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

  if (viewState === 'summary') {
    return (
      <SummaryView
        clientData={clientData}
        onUpdateClientData={onUpdateClientData}
        quoteData={quoteData}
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
        onBack={() => setViewState('config')}
        onConfirm={() => {
          onSuccess();
          setViewState('success');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onRemoveAddon={handleRemoveAddon}
      />
    );
  }

  const showFooter = Boolean(quoteState.category && STEP_CONTINUE_FOOTER.includes(currentStep));

  return (
    <div className="relative min-h-[100dvh] bg-[#FAFAF9] dark:bg-[#080808] text-stone-900 dark:text-neutral-100 flex flex-col transition-colors duration-300">
      <div className="fixed inset-0 bg-[#FAFAF9] dark:bg-[#080808] -z-10 transition-colors duration-300" />

      {/* Botão Voltar alinhado na mesma linha do Completo e Tema */}
      <button
        type="button"
        onClick={popStep}
        className="fixed top-3 left-3 sm:top-5 sm:left-6 md:top-6 md:left-8 z-[70] w-9 h-9 rounded-full bg-white/95 dark:bg-[#141414]/90 hover:bg-white dark:hover:bg-[#1c1c1c] border border-stone-200/90 dark:border-white/[0.1] hover:border-brand-DEFAULT/50 text-stone-700 dark:text-neutral-200 hover:text-stone-950 dark:hover:text-white backdrop-blur-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] dark:shadow-[0_4px_25px_rgba(0,0,0,0.6)] transition-all duration-300 flex items-center justify-center cursor-pointer select-none"
        title="Voltar"
        aria-label="Voltar"
      >
        <ArrowLeft className="w-4 h-4" />
      </button>

      {/* Header minimalista */}
      <div className="pt-14 sm:pt-6 md:pt-8 px-4 md:px-6 pb-2 w-full max-w-3xl mx-auto flex flex-col items-center relative z-20">
        <div className="w-full relative flex justify-center items-center mb-8">
          <button
            type="button"
            onClick={() => (onNavigateHome ? onNavigateHome() : onBack())}
            className="cursor-pointer"
          >
            <Logo className="w-40 sm:w-48 opacity-90" />
          </button>
        </div>

        <h1 className="text-2xl sm:text-3xl font-serif text-stone-900 dark:text-white text-center leading-snug max-w-md">
          {stepMeta.title}
        </h1>
        {stepMeta.subtitle && (
          <p className="text-xs sm:text-sm text-stone-500 dark:text-neutral-400 text-center mt-1.5">
            {stepMeta.subtitle}
          </p>
        )}
      </div>

      {/* Pergunta atual (sempre limpa e centralizada) */}
      <div className={cn('flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-6 flex flex-col items-center', showFooter ? 'pb-36' : 'pb-16')}>
          <motion.div
            key={currentStep}
            custom={direction}
            variants={wizardStepVariants}
            initial="enter"
            animate="center"
            className="w-full flex flex-col items-center"
          >
            {renderStepContent()}
          </motion.div>
      </div>

      {/* Preço em tempo real no rodapé quando o serviço já está escolhido */}
      {showFooter && (
        <StickyFooter
          totalPrice={totalPrice}
          onApprove={handleContinueFromFooter}
          isApproved={false}
          showPrice={quoteState.category !== 'custom'}
          disabled={false}
          customLabel={currentStep === 'addons' || currentStep === 'studio_photo_pack' ? 'Ver Resumo' : 'Continuar'}
        />
      )}

      {/* Modal de localização */}
      <React.Suspense fallback={null}>
        <LocationMapModal
          isOpen={isMapOpen}
          onClose={() => setIsMapOpen(false)}
          onSelectLocation={(address) => {
            onUpdateClientData({ ...clientData, location: address });
            setIsMapOpen(false);
            if (isQuickMode && !clientData.name) {
              setIsNameModalOpen(true);
            } else {
              setViewState('summary');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }
          }}
          initialAddress={clientData.location}
        />
      </React.Suspense>

      {/* Modal de nome (Quick Mode) */}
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
              className="relative bg-white/95 dark:bg-neutral-900/95 backdrop-blur-xl border border-stone-200/90 dark:border-white/10 p-6 sm:p-8 rounded-2xl w-full max-w-sm shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setIsNameModalOpen(false)}
                className="absolute top-6 right-6 text-stone-400 hover:text-stone-900 dark:text-neutral-500 dark:hover:text-white transition-colors"
              >
                <X size={20} />
              </button>
              <div className="mb-6 flex justify-center">
                <div className="p-4 bg-brand-DEFAULT/10 rounded-full text-brand-DEFAULT">
                  <User size={34} strokeWidth={1.5} />
                </div>
              </div>
              <h3 className="text-2xl text-stone-900 dark:text-white font-serif text-center mb-2">
                Como podemos te chamar?
              </h3>
              <div className="space-y-4 mt-6">
                <input
                  type="text"
                  placeholder="Seu nome..."
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  autoFocus
                  className="w-full bg-stone-100 dark:bg-black/40 border border-stone-200/90 dark:border-white/10 rounded-2xl px-5 py-4 text-stone-900 dark:text-white placeholder-stone-400 focus:border-brand-DEFAULT outline-none text-lg text-center"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && tempName.trim().length >= 2) {
                      onUpdateClientData({ ...clientData, name: tempName.trim() });
                      setIsNameModalOpen(false);
                      setViewState('summary');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                />
                <Button
                  className="w-full py-4 text-lg"
                  onClick={() => {
                    if (tempName.trim().length < 2) return;
                    onUpdateClientData({ ...clientData, name: tempName.trim() });
                    setIsNameModalOpen(false);
                    setViewState('summary');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  disabled={tempName.trim().length < 2}
                >
                  Continuar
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

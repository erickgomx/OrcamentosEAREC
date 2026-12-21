// ============================================================================
// EAREC AUDIOVISUAL - CONFIGURADOR DE PACOTES E ADICIONAIS (UpsellList.tsx)
// ============================================================================
// Olá, dev! 👋
// Este é o componente mais rico em interatividade e opções de negócio da EAREC.
// Ele gerencia a renderização dos 3 passos principais do configurador:
// 
// PASSO 1 - CATEGORIAS (viewMode: 'categories'):
// Apresenta os cards de ocasião: Casamento, Social, Comercial, Estúdio, Produção, Personalizado.
// 
// PASSO 2 - PACOTES (viewMode: 'services'):
// Apresenta os cards de pacotes específicos da categoria selecionada com composição e valores base.
// 
// PASSO 3 - PERSONALIZAÇÃO (viewMode: 'config'):
// Controles de quantidade (+/-), horas de cobertura, escolha de câmera vs mobile,
// adicionais de drone, fotos em tempo real e cálculo de frete por geolocalização.
// ============================================================================
import React, { useState } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { Heart, HeartHandshake, Sparkles, Hand, Gem, MessageCircle, Gift, Users, GlassWater, PlaneTakeoff, GraduationCap, Building2, Camera, MapPin, Search, Clock, Zap, Video, Minus, Plus, ChevronRight, HelpCircle, Check, Play, Map as MapIcon, X, Battery, Star, User, FileSignature, Church, Cake, CakeSlice, PartyPopper, Crown, Baby, CalendarHeart, Clapperboard, Aperture, Film, Layers } from 'lucide-react';
import { cn } from '../../lib/utils';
import { AppConfig } from '../../config/AppConfig';
import { PricingEngine } from '../../core/PricingEngine';
import AnimatedNumber from '../ui/AnimatedNumber';

import { fadeInUp, staggerContainer, modalVariants, cardItemVariants } from '../../lib/animations';
import { createPortal } from 'react-dom';

const infoModalVariants = {
    hidden: { opacity: 0, scale: 0.85, y: 30, filter: 'blur(12px)' },
    visible: { 
        opacity: 1, 
        scale: 1, 
        y: 0, 
        filter: 'blur(0px)',
        transition: { type: "spring", stiffness: 300, damping: 24, mass: 0.8 } 
    },
    exit: { 
        opacity: 0, 
        scale: 0.9, 
        y: 15, 
        filter: 'blur(8px)',
        transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] } 
    }
};

interface UpsellListProps {
  category: string;
  setCategory: (c: any) => void;
  serviceId: string;
  handleServiceSelect: (serviceId: string, selectionMode?: 'duration' | 'quantity') => void;
  clientData: any;
  viewMode: 'categories' | 'services' | 'config';
  hours: number; setHours: (n: number) => void;
  qty: number; setQty: (n: number) => void;
  videoQty: number; setVideoQty: (n: number) => void;
  droneQty: number; setDroneQty: (n: number) => void;
  camCapHours?: number; setCamCapHours?: (n: number) => void;
  mobileCapHours?: number; setMobileCapHours?: (n: number) => void;
  edit30sQty?: number; setEdit30sQty?: (n: number) => void;
  edit1minQty?: number; setEdit1minQty?: (n: number) => void;
  projectType?: 'commercial' | 'personal'; setProjectType?: (m: 'commercial' | 'personal') => void;
  addDrone: boolean; setAddDrone: (b: boolean) => void;
  addRealTime: boolean; setAddRealTime: (b: boolean) => void;
  distance: number; travelCost: number; isMapOpen: boolean; setIsMapOpen: (b: boolean) => void;
  selectionMode: 'duration' | 'quantity'; setSelectionMode: (m: 'duration' | 'quantity') => void;
  isQuickMode?: boolean; onContactRequest: () => void;
  commercialMode: 'on_location' | 'studio'; setCommercialMode: (m: 'on_location' | 'studio') => void;
  videoDevice?: 'mobile' | 'camera'; setVideoDevice?: (d: 'mobile' | 'camera') => void;
  mesversarioPlan?: 'single' | 'annual'; setMesversarioPlan?: (p: 'single' | 'annual') => void;
}

const CategoryCard = ({ active, onClick, icon: Icon, label, desc, index = 0 }: any) => (
    <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: index * 0.04 }}
        whileHover={{ scale: 1.025, y: -2 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        className={cn(
            "group relative flex flex-col items-center justify-center p-4 sm:p-5 md:p-6 rounded-2xl md:rounded-3xl border transition-colors duration-200 cursor-pointer text-center h-full min-h-[145px] sm:min-h-[175px] md:min-h-[200px] overflow-hidden backdrop-blur-md",
            active 
                ? "bg-white dark:bg-[#181818] border-2 border-[#DC2626] shadow-[0_8px_30px_rgba(220,38,38,0.18)] ring-2 ring-[#DC2626]/20" 
                : "bg-white/95 dark:bg-[#121212]/90 border border-stone-200/90 dark:border-white/[0.08] hover:border-stone-300 dark:hover:border-white/20 hover:bg-white dark:hover:bg-[#181818] shadow-[0_4px_20px_rgba(0,0,0,0.04)] dark:shadow-none"
        )}
    >
        <div className={cn(
            "absolute top-3 right-3 w-3 h-3 rounded-full transition-all duration-500",
            active ? "bg-brand-DEFAULT shadow-[0_0_15px_rgba(220,38,38,0.8)] border border-brand-DEFAULT/50" : "bg-white/10"
        )} />
        
        <div className={cn(
            "p-3 sm:p-4 rounded-2xl mb-2 transition-colors duration-200",
            active ? "bg-brand-DEFAULT/15 text-brand-DEFAULT shadow-[0_0_20px_rgba(220,38,38,0.25)]" : "bg-neutral-100 dark:bg-white/5 text-neutral-600 dark:text-neutral-300 group-hover:bg-neutral-200 dark:group-hover:bg-white/10 group-hover:text-neutral-900 dark:group-hover:text-white"
        )}>
            <Icon size={28} strokeWidth={1.5} className="sm:w-8 sm:h-8" />
        </div>
        <div className="space-y-1 text-center px-0 sm:px-1 w-full mt-1">
            <p className={cn(
                "text-xs sm:text-sm md:text-base font-semibold whitespace-normal leading-tight break-words transition-colors duration-300",
                active ? "text-stone-950 dark:text-white font-bold" : "text-stone-800 group-hover:text-stone-950 dark:text-neutral-200 dark:group-hover:text-white font-semibold"
            )}>
                {label}
            </p>
            <AnimatePresence mode="wait">
                {active && (
                    <motion.p 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="text-[11px] sm:text-xs text-neutral-400 font-normal leading-snug mt-1"
                    >
                        {desc}
                    </motion.p>
                )}
            </AnimatePresence>
        </div>
    </motion.div>
);

export const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
};

const UpsellList: React.FC<UpsellListProps> = (props) => {
  const {
    category, setCategory, serviceId, handleServiceSelect, clientData, viewMode,
    hours, setHours, qty, setQty, videoQty, setVideoQty, droneQty, setDroneQty, camCapHours, setCamCapHours, mobileCapHours, setMobileCapHours, edit30sQty, setEdit30sQty, edit1minQty, setEdit1minQty,
    addDrone, setAddDrone, addRealTime, setAddRealTime,
    distance, travelCost, isMapOpen, setIsMapOpen,
    selectionMode, setSelectionMode,
    isQuickMode = false,
    onContactRequest,
    commercialMode, setCommercialMode, projectType, setProjectType,
    videoDevice = 'mobile', setVideoDevice,
    mesversarioPlan = 'single', setMesversarioPlan
  } = props;

  const [infoData, setInfoData] = useState<{ title: string; desc: string; price: string } | null>(null);

  const TABLE = AppConfig.PRICING_TABLE;

  const categories = [
    { id: 'video_production', label: 'Monte seu Pacote', desc: 'Projetos Especiais', icon: Video },
    { id: 'wedding', label: 'Casamento', desc: 'Cobertura Completa', icon: Heart },
    { id: 'social', label: 'Social', desc: 'Aniversários e Festas', icon: Users },
    { id: 'commercial', label: 'Comercial', desc: 'Marcas e Produtos', icon: Building2 },
    { id: 'studio', label: 'Estúdio', desc: 'Retratos e Ensaios', icon: Camera },
    { id: 'custom', label: 'Personalizado', desc: 'Outras Demandas', icon: MessageCircle }
  ];



  
  const isDroneQuantity = category === 'video_production' && serviceId === 'drone';
  const isVideoQuantity = serviceId === 'comm_video' || serviceId === 'edit_only' || serviceId === 'social_video';
  const minQty = isVideoQuantity || isDroneQuantity ? 1 : (serviceId === 'studio_photo' ? 7 : 8);
  const getIncrementPrice = (type: string) => {
    if (type === 'combo_photo') return 20;
    if (type === 'combo_video') return videoDevice === 'camera' ? 600 : 350;
    if (type === 'qty') {
        if (serviceId === 'comm_photo') return 20;
        if (serviceId === 'studio_photo') return 25;
        if (serviceId === 'comm_video' || serviceId === 'social_video') return videoDevice === 'camera' ? 600 : 350;
        if (category === 'social') return 25;
        if (category === 'video_production' && serviceId === 'drone') return projectType === 'commercial' ? 300 : 250;
        if (category === 'video_production' && serviceId === 'edit_only') return projectType === 'commercial' ? 180 : 150;
    }
    if (type === 'hours' || type === 'hour') {
        if (category === 'wedding') return 250;
        if (category === 'social') return 250;
        if (category === 'commercial' && serviceId === 'comm_event') return 250;
        if (category === 'studio') return 175;
        if (category === 'video_production') {
            if (serviceId === 'cam_cap') return projectType === 'commercial' ? 300 : 200;
            if (serviceId === 'mobile_cap') return projectType === 'commercial' ? 150 : 100;
        }
    }
    return 0;
  };
  const realTimePrice = AppConfig.PRICING_TABLE.wedding.realtime.fixed;

  const handleCustomProjectClick = () => {
    onContactRequest();
  };

  const isCustomBundle = false; // Removido para usar o grid padrão
  
  const currentCameraVideoPrice = PricingEngine.getVideoUnitPrice(category as any, serviceId as any, 'camera');
  const isMesversario = category === 'social' && serviceId === 'mesversario';
  const isCombo = category === 'commercial' && serviceId === 'comm_combo';
  const showDuration = (selectionMode === 'duration') && !['custom_bundle'].includes(serviceId) && category !== 'video_production' && serviceId !== 'social_video' && !isMesversario;
  const showQuantity = !['custom_bundle'].includes(serviceId) && !isCombo && !isMesversario && (selectionMode === 'quantity' || category === 'commercial' || serviceId === 'social_video') && category !== 'video_production';
  const showDroneAddon = !['studio'].includes(category) && !['custom_bundle', 'edit_only', 'drone'].includes(serviceId) && !isMesversario;
  const isNoTravelCost = category === 'studio' || serviceId === 'edit_only' || (category === 'commercial' && commercialMode === 'studio') || (category === 'social' && serviceId === 'mesversario' && commercialMode === 'studio');
  const requiresLocation = !isNoTravelCost && category !== 'custom';
  const hasLocation = Boolean(clientData?.location && clientData.location.trim().length >= 3);

  const gridClasses = cn(
    "grid grid-cols-2 md:grid-cols-2 gap-2 sm:gap-4 md:gap-6 w-full mx-auto items-stretch",
    "max-w-5xl"
  );

  return (
    <section className="w-full">


      {viewMode === 'categories' && (
        <div
          key="categories-view"
          className="space-y-8 w-full flex flex-col items-center max-w-4xl mx-auto pb-6 sm:pb-8"
        >
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 sm:gap-4 md:gap-6 w-full">
                {categories.map((cat, i) => (
                    <CategoryCard 
                        key={cat.id}
                        {...cat}
                        active={category === cat.id}
                        onClick={() => setCategory(cat.id)}
                        index={i}
                    />
                ))}
            </div>
        </div>
      )}
      {viewMode === 'services' && (
        <div
          key="services-view"
          className="space-y-6 sm:space-y-8 w-full flex flex-col items-center pb-6 sm:pb-8"
        >
                
            {category === 'commercial' && commercialMode && (
                <div className="flex flex-col items-center mb-10 w-full max-w-3xl mx-auto">
                    <p className="text-center text-xs uppercase tracking-widest text-[#DC2626] mb-3 font-bold">Onde será o serviço?</p>
                    <div className="flex bg-stone-200/80 dark:bg-black/40 rounded-xl p-1 w-full max-w-xs mx-auto border border-stone-300/60 dark:border-white/5">
                        <button 
                            onClick={() => setCommercialMode('on_location')} 
                            className={cn(
                                "flex-1 py-2 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2", 
                                commercialMode === 'on_location' ? "bg-white text-stone-900 dark:bg-white/10 dark:text-white shadow-sm font-semibold" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                            )}
                        >
                            <MapPin size={16} />
                            No Comércio
                        </button>
                        <button 
                            onClick={() => setCommercialMode('studio')} 
                            className={cn(
                                "flex-1 py-2 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2", 
                                commercialMode === 'studio' ? "bg-white text-stone-900 dark:bg-white/10 dark:text-white shadow-sm font-semibold" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                            )}
                        >
                            <Building2 size={16} />
                            No Estúdio
                        </button>
                    </div>
                </div>
            )}

            {selectionMode && (category === 'social') && (
                <div className="flex flex-col items-center mb-10 w-full max-w-3xl mx-auto">
                    <p className="text-center text-xs uppercase tracking-widest text-[#DC2626] mb-3 font-bold">Como deseja contratar?</p>
                    <div className="flex bg-stone-200/80 dark:bg-black/40 rounded-xl p-1 w-full max-w-xs mx-auto border border-stone-300/60 dark:border-white/5">
                        <button 
                            onClick={() => setSelectionMode('duration')} 
                            className={cn(
                                "flex-1 py-2 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2", 
                                selectionMode === 'duration' ? "bg-white text-stone-900 dark:bg-white/10 dark:text-white shadow-sm font-semibold" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                            )}
                        >
                            <Clock size={16} />
                            Por Tempo
                        </button>
                        <button 
                            onClick={() => setSelectionMode('quantity')} 
                            className={cn(
                                "flex-1 py-2 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2", 
                                selectionMode === 'quantity' ? "bg-white text-stone-900 dark:bg-white/10 dark:text-white shadow-sm font-semibold" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                            )}
                        >
                            <Camera size={16} />
                            Por Unidade
                        </button>
                    </div>
                </div>
            )}

            {!isCustomBundle && (
              <div 
                  key={`services-grid-${category}`}
                  className={gridClasses}
              >
                  {category === 'wedding' && (
                    <>
                        <ServiceCard index={0} active={serviceId === 'wedding_civil'} onClick={() => handleServiceSelect('wedding_civil')} onInfo={setInfoData} icon={FileSignature} title={TABLE.wedding.wedding_civil.label} price={formatCurrency(TABLE.wedding.wedding_civil.base)} composition={TABLE.wedding.wedding_civil.composition} desc={TABLE.wedding.wedding_civil.description} />
                        <ServiceCard index={1} active={serviceId === 'wedding_base'} onClick={() => handleServiceSelect('wedding_base')} onInfo={setInfoData} icon={Church} title={TABLE.wedding.wedding_base.label} price={formatCurrency(TABLE.wedding.wedding_base.base)} composition={TABLE.wedding.wedding_base.composition} desc={TABLE.wedding.wedding_base.description} />
                        <ServiceCard index={2} active={serviceId === 'wedding_classic'} onClick={() => handleServiceSelect('wedding_classic')} onInfo={setInfoData} icon={HeartHandshake} title={TABLE.wedding.wedding_classic.label} price={formatCurrency(TABLE.wedding.wedding_classic.base)} composition={TABLE.wedding.wedding_classic.composition} desc={TABLE.wedding.wedding_classic.description} />
                        <ServiceCard index={3} active={serviceId === 'wedding_romance'} onClick={() => handleServiceSelect('wedding_romance')} onInfo={setInfoData} icon={Heart} title={TABLE.wedding.wedding_romance.label} price={formatCurrency(TABLE.wedding.wedding_romance.base)} composition={TABLE.wedding.wedding_romance.composition} desc={TABLE.wedding.wedding_romance.description} highlight />
                        <ServiceCard index={4} active={serviceId === 'wedding_essence'} onClick={() => handleServiceSelect('wedding_essence')} onInfo={setInfoData} icon={Gem} title={TABLE.wedding.wedding_essence.label} price={formatCurrency(TABLE.wedding.wedding_essence.base)} composition={TABLE.wedding.wedding_essence.composition} desc={TABLE.wedding.wedding_essence.description} highlight />
                        
                        <ServiceCard index={5} active={false} onClick={handleCustomProjectClick} onInfo={setInfoData} icon={MessageCircle} title="Personalizado" price="A Consultar" composition="Projeto Especial" desc="Demandas específicas? Fale com nossa equipe." />
                    </>
                  )}
                  {category === 'social' && (
                    <>
                        <ServiceCard index={0} active={serviceId === 'birthday'} onClick={() => handleServiceSelect('birthday', selectionMode || 'duration')} onInfo={setInfoData} icon={Cake} title={TABLE.social.birthday.label} price={selectionMode === 'duration' ? formatCurrency(TABLE.social.birthday.base) : "A partir de R$ 200"} composition={selectionMode === 'duration' ? TABLE.social.birthday.composition : "Mínimo 8 fotos inclusas"} desc={TABLE.social.birthday.description} />
                        <ServiceCard index={1} active={serviceId === 'social_event'} onClick={() => handleServiceSelect('social_event', selectionMode || 'duration')} onInfo={setInfoData} icon={Users} title={TABLE.social.social_event.label} price={selectionMode === 'duration' ? formatCurrency(TABLE.social.social_event.base) : "A partir de R$ 200"} composition={selectionMode === 'duration' ? TABLE.social.social_event.composition : "Mínimo 8 fotos inclusas"} desc={TABLE.social.social_event.description} highlight />
                        <ServiceCard index={2} active={serviceId === 'social_party'} onClick={() => handleServiceSelect('social_party', selectionMode || 'duration')} onInfo={setInfoData} icon={PartyPopper} title={TABLE.social.social_party.label} price={selectionMode === 'duration' ? formatCurrency(TABLE.social.social_party.base) : "A partir de R$ 200"} composition={selectionMode === 'duration' ? TABLE.social.social_party.composition : "Mínimo 8 fotos inclusas"} desc={TABLE.social.social_party.description} highlight />
                        <ServiceCard index={3} active={serviceId === 'fifteen'} onClick={() => handleServiceSelect('fifteen', selectionMode || 'duration')} onInfo={setInfoData} icon={Crown} title={TABLE.social.fifteen.label} price={selectionMode === 'duration' ? formatCurrency(TABLE.social.fifteen.base) : "A partir de R$ 200"} composition={selectionMode === 'duration' ? TABLE.social.fifteen.composition : "Mínimo 8 fotos inclusas"} desc={TABLE.social.fifteen.description} highlight />
                        <ServiceCard index={4} active={serviceId === 'fifteen_reduced'} onClick={() => handleServiceSelect('fifteen_reduced', selectionMode || 'duration')} onInfo={setInfoData} icon={Sparkles} title={TABLE.social.fifteen_reduced.label} price={selectionMode === 'duration' ? formatCurrency(TABLE.social.fifteen_reduced.base) : "A partir de R$ 200"} composition={selectionMode === 'duration' ? TABLE.social.fifteen_reduced.composition : "Mínimo 8 fotos inclusas"} desc={TABLE.social.fifteen_reduced.description} />
                        <ServiceCard index={5} active={serviceId === 'cha_revelacao'} onClick={() => handleServiceSelect('cha_revelacao', selectionMode || 'duration')} onInfo={setInfoData} icon={Baby} title={TABLE.social.cha_revelacao.label} price={selectionMode === 'duration' ? formatCurrency(TABLE.social.cha_revelacao.base) : "A partir de R$ 200"} composition={selectionMode === 'duration' ? TABLE.social.cha_revelacao.composition : "Mínimo 8 fotos inclusas"} desc={TABLE.social.cha_revelacao.description} />
                        <ServiceCard index={6} active={serviceId === 'mesversario'} onClick={() => handleServiceSelect('mesversario', 'quantity')} onInfo={setInfoData} icon={CakeSlice} title={TABLE.social.mesversario.label} price="A partir de R$ 300" composition={TABLE.social.mesversario.composition} desc={TABLE.social.mesversario.description} />
                        <ServiceCard 
                            index={7} 
                            active={serviceId === 'social_video'} 
                            onClick={() => {
                                handleServiceSelect('social_video', 'quantity');
                            }} 
                            onInfo={setInfoData} 
                            icon={Clapperboard} 
                            title={TABLE.social.social_video.label} 
                            price={videoDevice === 'camera' ? "R$ 600 / vídeo" : "R$ 350 / vídeo"} 
                            composition={videoDevice === 'camera' ? "Câmera Cinema Entregue" : "Vídeo Mobile Entregue"} 
                            desc={TABLE.social.social_video.description} 
                            highlight 
                            extraContent={
                                <div className="flex items-center justify-center bg-stone-100 dark:bg-black/50 p-1 rounded-xl border border-stone-200 dark:border-white/10 gap-1.5 w-full max-w-[210px] mx-auto mt-1">
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setVideoDevice?.('mobile');
                                        }}
                                        className={cn(
                                            "flex-1 py-1 px-1.5 text-[10px] sm:text-xs font-semibold rounded-lg transition-all text-center",
                                            videoDevice === 'mobile'
                                                ? "bg-[#DC2626] text-white shadow-sm"
                                                : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                        )}
                                    >
                                        Mobile (350)
                                    </button>
                                    <span className="text-[10px] text-stone-400 dark:text-neutral-500 font-semibold px-0.5 select-none lowercase">ou</span>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setVideoDevice?.('camera');
                                        }}
                                        className={cn(
                                            "flex-1 py-1 px-1.5 text-[10px] sm:text-xs font-semibold rounded-lg transition-all text-center",
                                            videoDevice === 'camera'
                                                ? "bg-[#DC2626] text-white shadow-sm"
                                                : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                        )}
                                    >
                                        Câmera (600)
                                    </button>
                                </div>
                            }
                        />
                        <ServiceCard index={4} active={false} onClick={handleCustomProjectClick} onInfo={setInfoData} icon={MessageCircle} title="Personalizado" price="A Consultar" composition="Projeto Especial" desc="Demandas específicas? Fale com nossa equipe." />
                    </>
                  )}
                  {category === 'commercial' && (
                    <>
                        <ServiceCard index={0} active={serviceId === 'comm_photo'} onClick={() => handleServiceSelect('comm_photo')} onInfo={setInfoData} icon={Camera} title={TABLE.commercial.comm_photo.label} price="R$ 20 / foto" composition={TABLE.commercial.comm_photo.composition} desc={TABLE.commercial.comm_photo.description} />
                        <ServiceCard 
                            index={1} 
                            active={serviceId === 'comm_video'} 
                            onClick={() => handleServiceSelect('comm_video')} 
                            onInfo={setInfoData} 
                            icon={Clapperboard} 
                            title={TABLE.commercial.comm_video.label} 
                            price={videoDevice === 'camera' ? "R$ 600 / vídeo" : "R$ 350 / vídeo"} 
                            composition={videoDevice === 'camera' ? "Câmera Cinema Entregue" : "Vídeo Mobile Entregue"} 
                            desc={TABLE.commercial.comm_video.description} 
                            highlight 
                            extraContent={
                                <div className="flex items-center justify-center bg-stone-100 dark:bg-black/50 p-1 rounded-xl border border-stone-200 dark:border-white/10 gap-1.5 w-full max-w-[210px] mx-auto mt-1">
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setVideoDevice?.('mobile');
                                        }}
                                        className={cn(
                                            "flex-1 py-1 px-1.5 text-[10px] sm:text-xs font-semibold rounded-lg transition-all text-center",
                                            videoDevice === 'mobile'
                                                ? "bg-[#DC2626] text-white shadow-sm"
                                                : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                        )}
                                    >
                                        Mobile (350)
                                    </button>
                                    <span className="text-[10px] text-stone-400 dark:text-neutral-500 font-semibold px-0.5 select-none lowercase">ou</span>
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setVideoDevice?.('camera');
                                        }}
                                        className={cn(
                                            "flex-1 py-1 px-1.5 text-[10px] sm:text-xs font-semibold rounded-lg transition-all text-center",
                                            videoDevice === 'camera'
                                                ? "bg-[#DC2626] text-white shadow-sm"
                                                : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                        )}
                                    >
                                        Câmera (600)
                                    </button>
                                </div>
                            }
                        />
                        <ServiceCard 
                            index={2} 
                            active={serviceId === 'comm_combo'} 
                            onClick={() => handleServiceSelect('comm_combo')} 
                            onInfo={setInfoData} 
                            icon={Layers} 
                            title="Pacote (Foto + Vídeo)" 
                            price={videoDevice === 'camera' ? "R$ 850 base" : "A partir de R$ 600"} 
                            composition={videoDevice === 'camera' ? "10 Fotos tratadas + 1 Vídeo Câmera" : "10 Fotos tratadas + 1 Vídeo Mobile"} 
                            desc={TABLE.commercial.comm_combo.description} 
                            highlight 
                        />
                        <ServiceCard index={3} active={false} onClick={handleCustomProjectClick} onInfo={setInfoData} icon={MessageCircle} title="Personalizado" price="A Consultar" composition="Projeto Especial" desc="Demandas específicas? Fale com nossa equipe." />
                    </>
                  )}
                  {category === 'studio' && (
                    <>
                        <ServiceCard 
                            index={0} 
                            active={serviceId === 'studio_photo'} 
                            onClick={() => handleServiceSelect('studio_photo', 'quantity')} 
                            onInfo={setInfoData} 
                            icon={Aperture} 
                            title={TABLE.studio.studio_photo.label} 
                            price="A partir de R$ 150" 
                            composition={TABLE.studio.studio_photo.composition} 
                            desc={TABLE.studio.studio_photo.description} 
                        />
                        <ServiceCard 
                            index={1} 
                            active={serviceId === 'studio_video'} 
                            onClick={() => handleServiceSelect('studio_video', 'duration')} 
                            onInfo={setInfoData} 
                            icon={Film} 
                            title={TABLE.studio.studio_video.label} 
                            price="R$ 350 base (2h)" 
                            composition={TABLE.studio.studio_video.composition} 
                            desc={TABLE.studio.studio_video.description} 
                            highlight 
                        />
                        <ServiceCard index={2} active={false} onClick={handleCustomProjectClick} onInfo={setInfoData} icon={MessageCircle} title="Personalizado" price="A Consultar" composition="Projeto Especial" desc="Demandas específicas? Fale com nossa equipe." />
                    </>
                  )}
                  
                  {category === 'custom' && (
                      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="!w-full !max-w-none col-span-3 bg-white/95 dark:bg-[#121212]/90 border border-stone-200/90 dark:border-white/[0.08] shadow-[0_10px_30px_-5px_rgba(0,0,0,0.06)] dark:shadow-xl p-6 md:p-10 rounded-2xl text-center backdrop-blur-sm flex flex-col items-center justify-center h-full">
                          <Star className="mx-auto text-[#DC2626] mb-4" size={32} />
                          <h3 className="font-serif text-2xl text-stone-900 dark:text-white mb-2 font-bold">Projeto Personalizado</h3>
                          <p className="text-stone-600 dark:text-neutral-400 mb-6 text-lg">Descreva sua necessidade específica no WhatsApp.</p>
                          <button 
                              className="bg-[#DC2626] hover:bg-[#B91C1C] text-white px-6 py-3 rounded-xl font-bold flex items-center gap-3 transition-colors shadow-lg shadow-red-600/20"
                              onClick={handleCustomProjectClick}
                          >
                              <MessageCircle size={22} />
                              Falar no WhatsApp
                          </button>
                      </motion.div>
                  )}
              </div>
            )}

            {/* PAINEL DE DETALHES DO PACOTE SELECIONADO (No fluxo natural do layout, logo abaixo dos cards) */}
            {category !== 'custom' && (
                <div 
                    className="w-full max-w-3xl mx-auto mt-4 sm:mt-6 p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white/95 dark:bg-[#121212]/90 border border-stone-200/90 dark:border-white/[0.08] backdrop-blur-md text-center shadow-[0_4px_20px_rgba(0,0,0,0.04)] dark:shadow-xl relative overflow-hidden"
                >
                    <div className="absolute top-0 left-1/4 right-1/4 h-px bg-gradient-to-r from-transparent via-[#DC2626]/60 to-transparent" />

                    <AnimatePresence mode="wait">
                    {category === 'video_production' ? (
                        <motion.div 
                            key="video_prod_details"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.25 }}
                            className="flex flex-col items-center text-center space-y-2 max-w-2xl mx-auto"
                        >
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-[#DC2626] shadow-[0_0_8px_rgba(220,38,38,0.8)]" />
                                <h3 className="text-base sm:text-lg md:text-xl font-serif text-stone-900 dark:text-white font-bold">
                                    Projetos Especiais
                                </h3>
                            </div>
                            <p className="text-xs sm:text-sm text-stone-600 dark:text-neutral-300 font-normal leading-relaxed max-w-md mx-auto">
                                Selecione e adicione exatamente os serviços que você precisa.
                            </p>
                        </motion.div>
                    ) : serviceId && (AppConfig.PRICING_TABLE as any)[category]?.[serviceId] ? (
                        <motion.div 
                            key={serviceId}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.25 }}
                            className="flex flex-col items-center text-center space-y-2 max-w-3xl mx-auto"
                        >
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-[#DC2626] shadow-[0_0_8px_rgba(220,38,38,0.8)]" />
                                <h3 className="text-base sm:text-lg md:text-xl font-serif text-[#DC2626] font-bold">
                                    {(AppConfig.PRICING_TABLE as any)[category][serviceId].label}
                                </h3>
                            </div>
                            <p className="text-xs sm:text-sm text-stone-700 dark:text-neutral-200 font-normal leading-relaxed max-w-xl mx-auto">
                                {(AppConfig.PRICING_TABLE as any)[category][serviceId].description}
                            </p>
                            {(AppConfig.PRICING_TABLE as any)[category][serviceId].composition && (
                                <div className="pt-1">
                                    <span className="inline-block text-[11px] sm:text-xs text-[#DC2626] bg-[#DC2626]/10 border border-[#DC2626]/20 px-3 py-1 rounded-full font-medium">
                                        {(AppConfig.PRICING_TABLE as any)[category][serviceId].composition}
                                    </span>
                                </div>
                            )}
                        </motion.div>
                    ) : (
                        <motion.div 
                            key="empty_selection"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="py-1"
                        >
                            <p className="text-xs sm:text-sm text-stone-500 dark:text-neutral-400">
                                Toque em uma opção acima para ver os detalhes do pacote.
                            </p>
                        </motion.div>
                    )}
                    </AnimatePresence>
                </div>
            )}
        </div>
      )}

      {/* === STEP 3: CONFIGURATION (DETAILS) === */}
      {viewMode === 'config' && (
        <div className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-500 flex flex-col items-center pb-6 sm:pb-8">
            
            {/* 1. QUANTITY / DURATION CONTROLS */}
            <AnimatePresence mode="wait">
                {category === 'video_production' && (
                    <motion.div 
                        key="video-prod-config"
                        variants={fadeInUp} initial="hidden" animate="visible" exit="hidden"
                        className="w-full max-w-2xl bg-white/95 dark:bg-[#121212]/80 p-4 md:p-8 rounded-[2rem] border border-stone-200/90 dark:border-white/[0.08] shadow-[0_15px_40px_-10px_rgba(0,0,0,0.06)] dark:shadow-2xl flex flex-col gap-6 backdrop-blur-xl relative overflow-hidden"
                    >
                        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand-DEFAULT/50 to-transparent" />
                        
                        <div className="text-center mb-6">
                            <h3 className="font-serif text-2xl text-stone-900 dark:text-white font-bold">Monte seu Pacote</h3>
                            <p className="text-stone-600 dark:text-neutral-400 text-sm mt-2">Escolha as quantidades para cada serviço desejado.</p>
                            
                            {/* Project Type Toggle */}
                            <div className="flex bg-stone-100 dark:bg-black/40 rounded-xl p-1 w-full max-w-xs mx-auto mt-6 border border-stone-200/90 dark:border-white/5">
                                <button
                                    onClick={() => setProjectType?.('personal')}
                                    className={cn(
                                        "flex-1 py-2 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2",
                                        projectType === 'personal' ? "bg-white text-stone-900 shadow-sm dark:bg-white/10 dark:text-white font-semibold" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                    )}
                                >
                                    <User size={16} />
                                    Pessoa Física
                                </button>
                                <button
                                    onClick={() => setProjectType?.('commercial')}
                                    className={cn(
                                        "flex-1 py-2 text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-2",
                                        projectType === 'commercial' ? "bg-white text-stone-900 shadow-sm dark:bg-white/10 dark:text-white font-semibold" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                    )}
                                >
                                    <Building2 size={16} />
                                    Comercial
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 md:gap-4 w-full">
                            <ProductionControlItem 
                                index={0}
                                icon={Camera} 
                                title="Fotos" 
                                desc={projectType === 'commercial' ? "R$ 30 / foto" : "R$ 25 / foto"} 
                                value={qty} 
                                setter={setQty} 
                                min={10} 
                                unitLabel="Fotos" 
                            />
                            <ProductionControlItem 
                                index={1}
                                icon={Video} 
                                title="Gravação com câmera" 
                                desc={projectType === 'commercial' ? "R$ 600 base (2h)" : "R$ 350 base (2h)"} 
                                value={camCapHours} 
                                setter={setCamCapHours} 
                                min={2} 
                                unitLabel="Horas" 
                            />
                            <ProductionControlItem 
                                index={2}
                                icon={Video} 
                                title="Gravação com celular" 
                                desc={projectType === 'commercial' ? "R$ 300 base (2h)" : "R$ 200 base (2h)"} 
                                value={mobileCapHours} 
                                setter={setMobileCapHours} 
                                min={2} 
                                unitLabel="Horas" 
                            />
                            <ProductionControlItem 
                                index={3}
                                icon={Zap} 
                                title="Edição (30s)" 
                                desc={projectType === 'commercial' ? "R$ 180 / vídeo" : "R$ 150 / vídeo"} 
                                value={edit30sQty} 
                                setter={setEdit30sQty} 
                                min={1} 
                                unitLabel="Vídeos" 
                            />
                            <ProductionControlItem 
                                index={4}
                                icon={Zap} 
                                title="Edição (1 min)" 
                                desc={projectType === 'commercial' ? "R$ 300 / vídeo" : "R$ 250 / vídeo"} 
                                value={edit1minQty} 
                                setter={setEdit1minQty} 
                                min={1} 
                                unitLabel="Vídeos" 
                            />
                            <ProductionControlItem 
                                index={5}
                                icon={PlaneTakeoff} 
                                title="Drone (Aéreo)" 
                                desc={projectType === 'commercial' ? "R$ 300 / bateria" : "R$ 250 / bateria"} 
                                value={droneQty} 
                                setter={setDroneQty} 
                                min={1} 
                                unitLabel="Baterias" 
                            />
                        </div>

                    </motion.div>
                  )}
{category !== 'video_production' && showDuration && (() => {
    const baseHours = (category === 'social' && serviceId === 'graduation') ? 4 : 2;
    const extraHours = Math.max(0, hours - baseHours);
    const hourPrice = getIncrementPrice('hour');

    return (
        <motion.div 
            key="duration"
            variants={fadeInUp} initial="hidden" animate="visible" exit="hidden"
            className="w-full max-w-lg bg-white/95 dark:bg-[#121212]/80 p-8 rounded-[2rem] border border-stone-200/90 dark:border-white/[0.08] shadow-[0_15px_40px_-10px_rgba(0,0,0,0.06)] dark:shadow-2xl flex flex-col items-center text-center backdrop-blur-xl relative overflow-hidden"
        >
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand-DEFAULT/50 to-transparent" />
            
            {extraHours > 0 && (
                <div className="absolute top-4 left-4 bg-brand-DEFAULT text-white text-[10px] font-bold px-2.5 py-1 rounded-md uppercase tracking-wider shadow-lg z-10 flex items-center gap-1">
                    <Sparkles size={11} />
                    +{extraHours}h Extra{extraHours > 1 ? 's' : ''} (+{formatCurrency(extraHours * hourPrice)})
                </div>
            )}
            
            <div 
                className="flex items-center gap-3 mb-2 relative group cursor-pointer"
                onClick={() => setInfoData({ 
                    title: "Tempo de Cobertura", 
                    desc: "Período contínuo de trabalho da equipe. Horas adicionais podem ser negociadas no dia do evento caso a festa se estenda.", 
                    price: "Info" 
                })}
            >
                 <Clock className="text-brand-DEFAULT" size={24} />
                 <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-stone-700 dark:text-neutral-300">Tempo de Cobertura</h3>
                 <HelpCircle size={18} className="text-stone-400 group-hover:text-stone-900 dark:text-neutral-600 dark:group-hover:text-white transition-colors" />
            </div>

            <p className="text-xs text-stone-600 dark:text-neutral-400 mb-6 max-w-sm">
                {extraHours > 0 
                    ? `Pacote com ${baseHours}h base + ${extraHours} hora${extraHours > 1 ? 's' : ''} adicional${extraHours > 1 ? 'is' : ''} (+R$ ${hourPrice}/h).` 
                    : `Período contínuo de ${baseHours} horas de cobertura inclusas no pacote.`
                }
            </p>

            <div className="flex items-center justify-between w-full gap-8 px-4">
                <ControlBtn onClick={() => setHours(Math.max(baseHours, hours - 1))} icon={Minus} />
                <div className="text-center">
                    <span className="block text-6xl font-price font-bold text-stone-900 dark:text-white tracking-tighter mb-1 drop-shadow-sm dark:drop-shadow-lg">
                        <AnimatedNumber value={hours} />
                    </span>
                    <span className="text-xs text-stone-500 dark:text-neutral-500 font-bold uppercase tracking-[0.4em] block">Horas</span>
                    {extraHours > 0 ? (
                        <span className="text-[11px] text-brand-DEFAULT font-bold uppercase tracking-wider block mt-1">
                            {baseHours}h Base + {extraHours}h Extra{extraHours > 1 ? 's' : ''}
                        </span>
                    ) : (
                        <span className="text-[10px] text-stone-500 dark:text-neutral-500 font-medium block mt-1">
                            Tempo Base Incluso ({baseHours}h)
                        </span>
                    )}
                </div>
                <div className="flex flex-col items-center gap-2 group relative">
                    <PriceTooltip value={getIncrementPrice('hour')} />
                    <ControlBtn onClick={() => setHours(hours + 1)} icon={Plus} active />
                </div>
            </div>
        </motion.div>
    );
})()}

                {/* --- SELETOR DUPLO PARA PACOTE (Foto + Vídeo) --- */}
                {isCombo && setVideoQty && (
                   <motion.div 
                        key="combo-selector"
                        variants={fadeInUp} initial="hidden" animate="visible" exit="hidden"
                        className="w-full max-w-lg space-y-4"
                   >
                        {/* Seletor de Fotos */}
                        <div className="bg-white/95 dark:bg-[#121212]/80 p-6 rounded-[2rem] border border-stone-200/90 dark:border-white/[0.08] shadow-[0_15px_40px_-10px_rgba(0,0,0,0.06)] dark:shadow-2xl flex flex-col items-center text-center backdrop-blur-xl relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-r from-transparent via-brand-DEFAULT/50 to-transparent" />
                            
                            <div className="flex items-center gap-2 mb-4">
                                <Camera className="text-brand-DEFAULT" size={20} />
                                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-stone-700 dark:text-neutral-300">Fotos (Base 10)</h3>
                            </div>

                            <div className="flex items-center justify-between w-full gap-8 px-4">
                                <ControlBtn onClick={() => setQty(Math.max(10, qty - 1))} icon={Minus} />
                                <div className="text-center">
                                    <span className="block text-4xl font-price font-bold text-stone-900 dark:text-white tracking-tighter mb-1 drop-shadow-sm dark:drop-shadow-lg">
                                        <AnimatedNumber value={qty} />
                                    </span>
                                </div>
                                <div className="flex flex-col items-center gap-2 group relative">
                                    <PriceTooltip value={getIncrementPrice('combo_photo')} />
                                    <ControlBtn onClick={() => setQty(qty + 1)} icon={Plus} active />
                                </div>
                            </div>
                        </div>

                        {/* Seletor de Vídeos */}
                        <div className="bg-white/95 dark:bg-[#121212]/80 p-6 rounded-[2rem] border border-stone-200/90 dark:border-white/[0.08] shadow-[0_15px_40px_-10px_rgba(0,0,0,0.06)] dark:shadow-2xl flex flex-col items-center text-center backdrop-blur-xl relative overflow-hidden">
                            <div className="flex items-center gap-2 mb-4">
                                <Video className="text-brand-DEFAULT" size={20} />
                                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-stone-700 dark:text-neutral-300">Vídeos (Base 1)</h3>
                            </div>

                            {/* Seletor Mobile vs Câmera para o Pacote junto ao seletor de quantidade */}
                            <div className="flex items-center justify-center bg-stone-100 dark:bg-black/40 rounded-xl p-1 w-full max-w-xs mx-auto mb-6 border border-stone-200/90 dark:border-white/5 gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setVideoDevice?.('mobile')}
                                    className={cn(
                                        "flex-1 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5",
                                        videoDevice === 'mobile' ? "bg-brand-DEFAULT text-white shadow-sm" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                    )}
                                >
                                    📱 Mobile (R$ 350)
                                </button>
                                <span className="text-xs text-stone-400 dark:text-neutral-400 font-semibold px-1 select-none lowercase">ou</span>
                                <button
                                    type="button"
                                    onClick={() => setVideoDevice?.('camera')}
                                    className={cn(
                                        "flex-1 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5",
                                        videoDevice === 'camera' ? "bg-brand-DEFAULT text-white shadow-sm" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                    )}
                                >
                                    📷 Câmera (R$ 600)
                                </button>
                            </div>

                            <div className="flex items-center justify-between w-full gap-8 px-4">
                                <ControlBtn onClick={() => setVideoQty(Math.max(1, videoQty - 1))} icon={Minus} />
                                <div className="text-center">
                                    <span className="block text-4xl font-price font-bold text-stone-900 dark:text-white tracking-tighter mb-1 drop-shadow-sm dark:drop-shadow-lg">
                                        <AnimatedNumber value={videoQty} />
                                    </span>
                                </div>
                                <div className="flex flex-col items-center gap-2 group relative">
                                    <PriceTooltip value={getIncrementPrice('combo_video')} />
                                    <ControlBtn onClick={() => setVideoQty(videoQty + 1)} icon={Plus} active />
                                </div>
                            </div>
                        </div>
                   </motion.div>
                )}


                {showQuantity && (
                    <motion.div 
                        key="quantity"
                        variants={fadeInUp} initial="hidden" animate="visible" exit="hidden"
                        className="w-full max-w-lg bg-white/95 dark:bg-[#121212]/80 p-8 rounded-[2rem] border border-stone-200/90 dark:border-white/[0.08] shadow-[0_15px_40px_-10px_rgba(0,0,0,0.06)] dark:shadow-2xl flex flex-col items-center text-center backdrop-blur-xl relative overflow-hidden"
                    >
                        <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand-DEFAULT/50 to-transparent" />

                        <div 
                            className={cn(
                                "flex items-center gap-3 relative group cursor-pointer",
                                category === 'studio' && serviceId === 'studio_photo' ? "mb-2.5" : "mb-6"
                            )}
                            onClick={() => setInfoData({ 
                                title: isDroneQuantity ? "Quantidade de Baterias" : "Quantidade", 
                                desc: isDroneQuantity 
                                    ? "Número de baterias contratadas. Cada bateria oferece aprox. 20 minutos de voo técnico."
                                    : isVideoQuantity 
                                        ? "Número de vídeos editados ou produzidos. Inclui ajustes básicos de montagem e cor." 
                                        : "Número de arquivos digitais em alta resolução com tratamento de cor e pele inclusos.", 
                                price: "Info" 
                            })}
                        >
                             {isDroneQuantity 
                                ? <Battery className="text-brand-DEFAULT" size={24} /> 
                                : isVideoQuantity 
                                    ? <Video className="text-brand-DEFAULT" size={24} /> 
                                    : <Camera className="text-brand-DEFAULT" size={24} />
                             }
                             <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-stone-700 dark:text-neutral-300">
                                {isDroneQuantity ? "Baterias" : "Quantidade"}
                             </h3>
                             <HelpCircle size={18} className="text-stone-400 group-hover:text-stone-900 dark:text-neutral-600 dark:group-hover:text-white transition-colors" />
                        </div>

                        {category === 'studio' && serviceId === 'studio_photo' && (
                            <div className="mb-5 inline-flex items-center gap-1.5 bg-[#DC2626]/10 dark:bg-[#DC2626]/20 text-[#DC2626] dark:text-red-400 border border-[#DC2626]/25 text-[11px] sm:text-xs font-semibold px-3 py-1 rounded-full shadow-sm tracking-wide">
                                <Sparkles size={12} className="shrink-0 text-[#DC2626] dark:text-red-400" />
                                <span>{qty === 7 ? "Desconto Especial (R$ 150)" : qty === 13 ? "Promoção Especial (R$ 250)" : "R$ 25 / foto"}</span>
                            </div>
                        )}

                        {((category === 'commercial' && serviceId === 'comm_video') || (category === 'social' && serviceId === 'social_video')) && (
                            <div className="flex items-center justify-center bg-stone-100 dark:bg-black/40 rounded-xl p-1 w-full max-w-xs mx-auto mb-6 border border-stone-200/90 dark:border-white/5 gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setVideoDevice?.('mobile')}
                                    className={cn(
                                        "flex-1 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5",
                                        videoDevice === 'mobile' ? "bg-brand-DEFAULT text-white shadow-sm" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                    )}
                                >
                                    📱 Mobile (R$ 350)
                                </button>
                                <span className="text-xs text-stone-400 dark:text-neutral-400 font-semibold px-1 select-none lowercase">ou</span>
                                <button
                                    type="button"
                                    onClick={() => setVideoDevice?.('camera')}
                                    className={cn(
                                        "flex-1 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all flex items-center justify-center gap-1.5",
                                        videoDevice === 'camera' ? "bg-brand-DEFAULT text-white shadow-sm" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                    )}
                                >
                                    📷 Câmera (R$ 600)
                                </button>
                            </div>
                        )}

                        <div className="flex items-center justify-between w-full gap-8 px-4">
                            <ControlBtn onClick={() => setQty(Math.max(minQty, qty - 1))} icon={Minus} />
                            <div className="text-center">
                                <span className="block text-6xl font-price font-bold text-stone-900 dark:text-white tracking-tighter mb-2 drop-shadow-sm dark:drop-shadow-lg">
                                    <AnimatedNumber value={qty} />
                                </span>
                                <span className="text-xs text-stone-500 dark:text-neutral-500 font-bold uppercase tracking-[0.4em]">
                                    {isDroneQuantity ? "Baterias" : isVideoQuantity ? "Vídeos" : "Fotos"}
                                </span>
                            </div>
                            <div className="flex flex-col items-center gap-2 group relative">
                                <PriceTooltip value={getIncrementPrice('qty')} />
                                <ControlBtn onClick={() => setQty(qty + 1)} icon={Plus} active />
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* SELETOR DE PLANO E LOCAL PARA MÊSVERSÁRIO */}
            {isMesversario && (
                <motion.div 
                    variants={fadeInUp} 
                    initial="hidden"
                    animate="visible"
                    className="w-full max-w-lg bg-white/95 dark:bg-[#121212]/80 p-6 rounded-[2rem] border border-stone-200/90 dark:border-white/[0.08] shadow-[0_15px_40px_-10px_rgba(0,0,0,0.06)] dark:shadow-2xl flex flex-col items-center text-center backdrop-blur-xl relative overflow-hidden space-y-5"
                >
                    <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand-DEFAULT/50 to-transparent" />
                    
                    <div className="w-full">
                        <div className="flex items-center justify-center gap-2 mb-2">
                            <Camera className="text-brand-DEFAULT" size={20} />
                            <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-stone-800 dark:text-neutral-300">
                                Escolha o Plano de Mêsversário
                            </h3>
                        </div>
                        <div className="grid grid-cols-2 gap-2 w-full max-w-md mx-auto mt-3">
                            <button
                                type="button"
                                onClick={() => setMesversarioPlan?.('single')}
                                className={cn(
                                    "py-3 px-3 rounded-xl text-xs font-medium border transition-all flex flex-col items-center justify-center gap-1",
                                    mesversarioPlan === 'single'
                                        ? "bg-brand-DEFAULT border-brand-DEFAULT text-white shadow-md shadow-brand-DEFAULT/30 font-semibold"
                                        : "bg-stone-100 dark:bg-black/20 border-stone-200/90 dark:border-white/5 text-stone-700 dark:text-neutral-400 hover:text-stone-950 dark:hover:text-white"
                                )}
                            >
                                <span className="font-semibold">Avulso</span>
                                <span className="text-[11px] opacity-90">R$ 300,00 (10 fotos)</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setMesversarioPlan?.('annual')}
                                className={cn(
                                    "py-3 px-3 rounded-xl text-xs font-medium border transition-all flex flex-col items-center justify-center gap-1",
                                    mesversarioPlan === 'annual'
                                        ? "bg-brand-DEFAULT border-brand-DEFAULT text-white shadow-md shadow-brand-DEFAULT/30 font-semibold"
                                        : "bg-stone-100 dark:bg-black/20 border-stone-200/90 dark:border-white/5 text-stone-700 dark:text-neutral-400 hover:text-stone-950 dark:hover:text-white"
                                )}
                            >
                                <span className="font-semibold">Pacote Anual</span>
                                <span className="text-[11px] opacity-90">R$ 3.000,00</span>
                                <span className="text-[10px] opacity-80">10x de R$ 300,00/mês</span>
                            </button>
                        </div>
                    </div>

                    <div className="w-full pt-4 border-t border-stone-200/80 dark:border-white/10">
                        <p className="text-[11px] uppercase tracking-widest text-[#DC2626] mb-3 font-bold">Onde será o ensaio?</p>
                        <div className="flex bg-stone-100 dark:bg-black/40 rounded-xl p-1 w-full max-w-xs mx-auto border border-stone-200/90 dark:border-white/5 gap-1">
                            <button
                                type="button"
                                onClick={() => setCommercialMode('studio')}
                                className={cn(
                                    "flex-1 py-2 text-xs font-medium rounded-lg transition-all flex items-center justify-center gap-1.5",
                                    commercialMode === 'studio' ? "bg-white text-stone-900 dark:bg-white/10 dark:text-white shadow-sm font-semibold" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                )}
                            >
                                <Building2 size={14} />
                                Estúdio (Isento)
                            </button>
                            <button
                                type="button"
                                onClick={() => setCommercialMode('on_location')}
                                className={cn(
                                    "flex-1 py-2 text-xs font-medium rounded-lg transition-all flex items-center justify-center gap-1.5",
                                    commercialMode !== 'studio' ? "bg-white text-stone-900 dark:bg-white/10 dark:text-white shadow-sm font-semibold" : "text-stone-600 dark:text-neutral-400 hover:text-stone-900 dark:hover:text-white"
                                )}
                            >
                                <MapPin size={14} />
                                Externo (À parte)
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* SELETOR DE VÍDEO PARA EVENTOS SOCIAIS E CASAMENTOS (Mobile ou Câmera) */}
            {(category === 'social' || category === 'wedding') && serviceId !== 'social_video' && !isMesversario && (
                <motion.div 
                    variants={fadeInUp} 
                    initial="hidden"
                    animate="visible"
                    className="w-full max-w-lg bg-white/95 dark:bg-[#121212]/80 p-6 rounded-[2rem] border border-stone-200/90 dark:border-white/[0.08] shadow-[0_15px_40px_-10px_rgba(0,0,0,0.06)] dark:shadow-2xl flex flex-col items-center text-center backdrop-blur-xl relative overflow-hidden"
                >
                    <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand-DEFAULT/50 to-transparent" />
                    
                    {serviceId === 'wedding_essence' ? (
                        <>
                            {/* Pacote Mais Essência: 1 Vídeo Já Incluso no Pacote */}
                            <div className="flex items-center gap-2 mb-2">
                                <Video className="text-brand-DEFAULT" size={20} />
                                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-stone-800 dark:text-neutral-300">
                                    Vídeo da Cerimônia (1 Incluso)
                                </h3>
                            </div>
                            <p className="text-xs text-stone-600 dark:text-neutral-400 mb-4 max-w-sm">
                                O Pacote Mais Essência já inclui 1 vídeo completo da cerimônia. Escolha o formato da gravação do vídeo incluso:
                            </p>

                            {/* Seletor Mobile / Câmera para o vídeo já incluso */}
                            <div className="grid grid-cols-2 gap-2 w-full max-w-xs mb-5">
                                <button
                                    type="button"
                                    onClick={() => setVideoDevice?.('mobile')}
                                    className={cn(
                                        "py-2.5 px-3 rounded-xl text-xs font-medium border transition-all flex flex-col items-center justify-center gap-0.5",
                                        videoDevice === 'mobile'
                                            ? "bg-brand-DEFAULT border-brand-DEFAULT text-white shadow-md shadow-brand-DEFAULT/30 font-semibold"
                                            : "bg-stone-100 dark:bg-black/20 border-stone-200/90 dark:border-white/5 text-stone-700 dark:text-neutral-400 hover:text-stone-950 dark:hover:text-white"
                                    )}
                                >
                                    <span>📱 Mobile</span>
                                    <span className="text-[10px] opacity-80">Incluso no Pacote</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setVideoDevice?.('camera')}
                                    className={cn(
                                        "py-2.5 px-3 rounded-xl text-xs font-medium border transition-all flex flex-col items-center justify-center gap-0.5",
                                        videoDevice === 'camera'
                                            ? "bg-brand-DEFAULT border-brand-DEFAULT text-white shadow-md shadow-brand-DEFAULT/30 font-semibold"
                                            : "bg-stone-100 dark:bg-black/20 border-stone-200/90 dark:border-white/5 text-stone-700 dark:text-neutral-400 hover:text-stone-950 dark:hover:text-white"
                                    )}
                                >
                                    <span>📷 Câmera Cinema</span>
                                    <span className="text-[10px] opacity-80">Incluso no Pacote</span>
                                </button>
                            </div>

                            {/* Oferta de Vídeos Adicionais / Extras */}
                            <div className="pt-4 border-t border-stone-200/80 dark:border-white/10 w-full flex flex-col items-center">
                                <span className="text-xs font-bold uppercase tracking-wider text-stone-800 dark:text-neutral-300 mb-1">
                                    Deseja Adicionar Vídeos Extras?
                                </span>
                                <span className="text-[11px] text-stone-500 dark:text-neutral-400 mb-3">
                                    {videoDevice === 'camera'
                                        ? `+${formatCurrency(currentCameraVideoPrice)} por vídeo adicional (Câmera)`
                                        : "+R$ 350 por vídeo adicional (Mobile • R$ 400 acima de 3h–4h)"}
                                </span>
                                
                                <div className="flex items-center justify-between w-full max-w-xs px-2">
                                    <ControlBtn onClick={() => setVideoQty?.(Math.max(0, (videoQty || 0) - 1))} icon={Minus} />
                                    <div className="text-center">
                                        <span className="font-price font-bold text-stone-900 dark:text-white text-xl block leading-none">
                                            {videoQty || 0}
                                        </span>
                                        <span className="text-[10px] text-stone-500 dark:text-neutral-400 uppercase font-semibold mt-1 block">
                                            {(videoQty || 0) === 0 ? "Nenhum extra (1 incluso)" : `${videoQty} extra(s) (+ ${videoQty} vídeo${videoQty > 1 ? 's' : ''})`}
                                        </span>
                                    </div>
                                    <ControlBtn onClick={() => setVideoQty?.((videoQty || 0) + 1)} icon={Plus} active />
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="flex items-center gap-2 mb-2">
                                <Video className="text-brand-DEFAULT" size={20} />
                                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-stone-800 dark:text-neutral-300">
                                    Deseja Incluir Vídeo?
                                </h3>
                            </div>
                            <p className="text-xs text-stone-600 dark:text-neutral-400 mb-4 max-w-sm">
                                {category === 'wedding'
                                    ? "Adicione gravação de vídeo para registrar os melhores momentos da cerimônia."
                                    : "Adicione gravação de vídeo para registrar momentos marcantes do evento."}
                            </p>

                            <div className="grid grid-cols-3 gap-2 w-full max-w-md">
                                <button
                                    type="button"
                                    onClick={() => setVideoQty?.(0)}
                                    className={cn(
                                        "py-3 px-2 rounded-xl text-xs font-medium border transition-all flex flex-col items-center justify-center gap-1",
                                        (!videoQty || videoQty === 0)
                                            ? "bg-stone-900 text-white border-stone-900 dark:bg-white/10 dark:border-white/30 dark:text-white shadow-sm"
                                            : "bg-stone-100 dark:bg-black/20 border-stone-200/90 dark:border-white/5 text-stone-700 dark:text-neutral-400 hover:text-stone-950 dark:hover:text-white"
                                    )}
                                >
                                    <span className="font-semibold">Sem Vídeo</span>
                                    <span className="text-[10px] opacity-75">Apenas fotos</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setVideoDevice?.('mobile');
                                        setVideoQty?.(Math.max(1, videoQty || 1));
                                    }}
                                    className={cn(
                                        "py-3 px-2 rounded-xl text-xs font-medium border transition-all flex flex-col items-center justify-center gap-1",
                                        videoQty > 0 && videoDevice === 'mobile'
                                            ? "bg-brand-DEFAULT border-brand-DEFAULT text-white shadow-md shadow-brand-DEFAULT/30"
                                            : "bg-stone-100 dark:bg-black/20 border-stone-200/90 dark:border-white/5 text-stone-700 dark:text-neutral-400 hover:text-stone-950 dark:hover:text-white"
                                    )}
                                >
                                    <span className="font-semibold">📱 Mobile</span>
                                    <span className="text-[10px] opacity-80">+R$ 350</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        setVideoDevice?.('camera');
                                        setVideoQty?.(Math.max(1, videoQty || 1));
                                    }}
                                    className={cn(
                                        "py-3 px-2 rounded-xl text-xs font-medium border transition-all flex flex-col items-center justify-center gap-1",
                                        videoQty > 0 && videoDevice === 'camera'
                                            ? "bg-brand-DEFAULT border-brand-DEFAULT text-white shadow-md shadow-brand-DEFAULT/30"
                                            : "bg-stone-100 dark:bg-black/20 border-stone-200/90 dark:border-white/5 text-stone-700 dark:text-neutral-400 hover:text-stone-950 dark:hover:text-white"
                                    )}
                                >
                                    <span className="font-semibold">📷 Câmera</span>
                                    <span className="text-[10px] opacity-80">+{formatCurrency(currentCameraVideoPrice)}</span>
                                </button>
                            </div>

                            {videoQty > 0 && videoDevice === 'mobile' && (
                                <p className="mt-3 text-[11px] text-stone-500 dark:text-neutral-400">
                                    Obs.: Vídeo Mobile sai por <strong>R$ 400</strong> para coberturas acima de 3h–4h.
                                </p>
                            )}
                            {category === 'social' && (serviceId === 'fifteen' || serviceId === 'fifteen_reduced') && (
                                <p className="mt-2 text-[11px] text-stone-500 dark:text-neutral-400">
                                    Drone opcional (adicional separado de R$ 250).
                                </p>
                            )}

                            {videoQty > 0 && (
                                <div className="mt-4 pt-3 border-t border-stone-200/80 dark:border-white/5 flex items-center justify-between w-full px-2">
                                    <span className="text-xs text-stone-700 dark:text-neutral-300 font-medium">
                                        Quantidade de vídeos:
                                    </span>
                                    <div className="flex items-center gap-3">
                                        <ControlBtn onClick={() => setVideoQty?.(Math.max(1, videoQty - 1))} icon={Minus} />
                                        <span className="font-price font-bold text-stone-900 dark:text-white text-lg w-6 text-center">{videoQty}</span>
                                        <ControlBtn onClick={() => setVideoQty?.(videoQty + 1)} icon={Plus} active />
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </motion.div>
            )}

            {/* SELETOR DE EDIÇÃO PARA VÍDEO NO ESTÚDIO (30s ou 1min) */}
            {category === 'studio' && serviceId === 'studio_video' && (
                <motion.div 
                    variants={fadeInUp} 
                    initial="hidden"
                    animate="visible"
                    className="w-full max-w-lg bg-white/95 dark:bg-[#121212]/80 p-6 rounded-[2rem] border border-stone-200/90 dark:border-white/[0.08] shadow-[0_15px_40px_-10px_rgba(0,0,0,0.06)] dark:shadow-2xl flex flex-col items-center text-center backdrop-blur-xl relative overflow-hidden"
                >
                    <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-brand-DEFAULT/50 to-transparent" />
                    
                    <div className="flex items-center gap-2 mb-2">
                        <Zap className="text-brand-DEFAULT" size={20} />
                        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-stone-800 dark:text-neutral-300">
                            Deseja Incluir Edição?
                        </h3>
                    </div>
                    <p className="text-xs text-stone-600 dark:text-neutral-400 mb-4 max-w-sm">
                        Adicione vídeos editados com cortes, cor e áudio finalizados para Reels, TikTok ou YouTube.
                    </p>

                    <div className="grid grid-cols-3 gap-2 w-full max-w-md">
                        <button
                            type="button"
                            onClick={() => {
                                setEdit30sQty?.(0);
                                setEdit1minQty?.(0);
                            }}
                            className={cn(
                                "py-3 px-2 rounded-xl text-xs font-medium border transition-all flex flex-col items-center justify-center gap-1",
                                (!edit30sQty && !edit1minQty)
                                    ? "bg-stone-900 text-white border-stone-900 dark:bg-white/10 dark:border-white/30 dark:text-white shadow-sm"
                                    : "bg-stone-100 dark:bg-black/20 border-stone-200/90 dark:border-white/5 text-stone-700 dark:text-neutral-400 hover:text-stone-950 dark:hover:text-white"
                            )}
                        >
                            <span className="font-semibold">Sem Edição</span>
                            <span className="text-[10px] opacity-75">Material bruto</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                const currentQty = (edit30sQty && edit30sQty > 0) ? edit30sQty : (edit1minQty && edit1minQty > 0) ? edit1minQty : 1;
                                setEdit1minQty?.(0);
                                setEdit30sQty?.(currentQty);
                            }}
                            className={cn(
                                "py-3 px-2 rounded-xl text-xs font-medium border transition-all flex flex-col items-center justify-center gap-1",
                                (edit30sQty && edit30sQty > 0)
                                    ? "bg-brand-DEFAULT border-brand-DEFAULT text-white shadow-md shadow-brand-DEFAULT/30"
                                    : "bg-stone-100 dark:bg-black/20 border-stone-200/90 dark:border-white/5 text-stone-700 dark:text-neutral-400 hover:text-stone-950 dark:hover:text-white"
                            )}
                        >
                            <span className="font-semibold">⚡ Até 30s</span>
                            <span className="text-[10px] opacity-80">+R$ 150/un</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                const currentQty = (edit1minQty && edit1minQty > 0) ? edit1minQty : (edit30sQty && edit30sQty > 0) ? edit30sQty : 1;
                                setEdit30sQty?.(0);
                                setEdit1minQty?.(currentQty);
                            }}
                            className={cn(
                                "py-3 px-2 rounded-xl text-xs font-medium border transition-all flex flex-col items-center justify-center gap-1",
                                (edit1minQty && edit1minQty > 0)
                                    ? "bg-brand-DEFAULT border-brand-DEFAULT text-white shadow-md shadow-brand-DEFAULT/30"
                                    : "bg-stone-100 dark:bg-black/20 border-stone-200/90 dark:border-white/5 text-stone-700 dark:text-neutral-400 hover:text-stone-950 dark:hover:text-white"
                            )}
                        >
                            <span className="font-semibold">🎬 Até 1 min</span>
                            <span className="text-[10px] opacity-80">+R$ 250/un</span>
                        </button>
                    </div>

                    {((edit30sQty && edit30sQty > 0) || (edit1minQty && edit1minQty > 0)) && (
                        <div className="mt-4 pt-3 border-t border-stone-200/80 dark:border-white/5 flex items-center justify-between w-full px-2">
                            <div className="text-left">
                                <span className="text-xs text-stone-700 dark:text-neutral-300 font-medium block">
                                    {(edit30sQty && edit30sQty > 0) ? "Vídeos editados (30s):" : "Vídeos editados (1 min):"}
                                </span>
                                <span className="text-[10px] text-stone-500 dark:text-neutral-500 font-mono">
                                    {(edit30sQty && edit30sQty > 0) ? "+ R$ 150 por vídeo" : "+ R$ 250 por vídeo"}
                                </span>
                            </div>
                            <div className="flex items-center gap-3">
                                <ControlBtn 
                                    onClick={() => {
                                        if (edit30sQty && edit30sQty > 0) {
                                            setEdit30sQty?.(Math.max(1, edit30sQty - 1));
                                        } else if (edit1minQty && edit1minQty > 0) {
                                            setEdit1minQty?.(Math.max(1, edit1minQty - 1));
                                        }
                                    }} 
                                    icon={Minus} 
                                />
                                <span className="font-price font-bold text-stone-900 dark:text-white text-lg w-6 text-center">
                                    {(edit30sQty && edit30sQty > 0) ? edit30sQty : edit1minQty}
                                </span>
                                <ControlBtn 
                                    onClick={() => {
                                        if (edit30sQty && edit30sQty > 0) {
                                            setEdit30sQty?.(edit30sQty + 1);
                                        } else if (edit1minQty && edit1minQty > 0) {
                                            setEdit1minQty?.(edit1minQty + 1);
                                        }
                                    }} 
                                    icon={Plus} 
                                    active 
                                />
                            </div>
                        </div>
                    )}
                </motion.div>
            )}

            {/* 2. ADDONS (Drone / RealTime) */}
            {(category === 'wedding' || category === 'social' || category === 'commercial' || category === 'video_production') && (

                <div 
                  className={cn(
                    "w-full max-w-lg grid gap-4",
                    showDroneAddon ? "grid-cols-2" : "grid-cols-1 max-w-xs" // Layout adaptativo se só tiver 1 item
                  )}
                >
                    {showDroneAddon && (
                        <AddonCard 
                            index={0}
                            label="Drone (Aéreo)" 
                            price={250} 
                            icon={PlaneTakeoff} 
                            active={addDrone} 
                            onClick={() => setAddDrone(!addDrone)}
                            onInfo={setInfoData}
                            desc={TABLE.video_production.drone.description}
                        />
                    )}
                    <AddonCard 
                        index={showDroneAddon ? 1 : 0}
                        label="Receber material na hora" 
                        price={realTimePrice} 
                        icon={Clock} 
                        active={addRealTime} 
                        onClick={() => setAddRealTime(!addRealTime)}
                        onInfo={setInfoData}
                        desc="Entrega imediata de uma seleção de fotos durante o evento para postagem nas redes sociais. Engajamento instantâneo."
                    />
                </div>
            )}

            {/* 3. LOGISTICS */}
            {requiresLocation && (
                <motion.div 
                    variants={fadeInUp} 
                    initial="hidden"
                    animate="visible"
                    onClick={() => setIsMapOpen(true)} 
                    className={cn(
                        "w-full max-w-lg border flex flex-col sm:flex-row sm:items-center justify-between cursor-pointer group hover:bg-stone-50 dark:hover:bg-white/[0.05] shadow-[0_4px_20px_rgba(0,0,0,0.04)] dark:shadow-none rounded-2xl p-4 md:p-6 transition-colors gap-2 sm:gap-4 overflow-hidden",
                        hasLocation
                            ? "border-stone-200/90 dark:border-white/[0.08] bg-white/95 dark:bg-white/[0.02]"
                            : "border-[#DC2626]/50 bg-[#DC2626]/[0.04] dark:bg-[#DC2626]/[0.08]"
                    )}
                >
                    <div className="flex items-center gap-3 md:gap-4 min-w-0 w-full flex-1">
                        <div className={cn(
                            "shrink-0 p-3 md:p-4 rounded-full group-hover:bg-brand-DEFAULT group-hover:text-white transition-colors flex items-center justify-center",
                            hasLocation
                                ? "bg-stone-100 dark:bg-white/5 text-brand-DEFAULT"
                                : "bg-[#DC2626]/15 text-[#DC2626]"
                        )}>
                            <MapPin size={20} className="md:w-6 md:h-6" />
                        </div>
                        <div className="text-left min-w-0 flex-1 overflow-hidden">
                            <p className="text-[10px] md:text-xs uppercase tracking-widest text-stone-500 dark:text-neutral-500 font-bold">
                                {hasLocation ? "Logística" : "Localização obrigatória"}
                            </p>
                            <p className="text-stone-900 dark:text-white text-sm md:text-lg font-medium mt-0.5 md:mt-1 truncate w-full block">
                                {hasLocation ? clientData.location : "Selecionar local para calcular deslocamento"}
                            </p>
                        </div>
                    </div>
                    <div className="text-left sm:text-right shrink-0 pl-14 sm:pl-0">
                         <p className="text-brand-DEFAULT md:text-stone-600 dark:md:text-neutral-400 text-xs md:text-sm font-medium font-price">
                             {!hasLocation
                                ? "Informar local"
                                : distance > 0
                                    ? `${distance}km • ${travelCost > 0 ? formatCurrency(travelCost) : "Grátis"}`
                                    : "Calculando..."}
                        </p>
                    </div>
                </motion.div>
            )}
        </div>
      )}

      {/* INFO MODAL */}
      {createPortal(
        <AnimatePresence>
          {infoData && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-6">
               <motion.div 
                  key="backdrop"
                  initial={{ opacity: 0, backdropFilter: 'blur(0px)' }} 
                  animate={{ opacity: 1, backdropFilter: 'blur(16px)' }} 
                  exit={{ opacity: 0, backdropFilter: 'blur(0px)' }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                  className="absolute inset-0 bg-black/60"
                  onClick={() => setInfoData(null)}
               />
               <motion.div 
                  key="modal"
                  variants={infoModalVariants} initial="hidden" animate="visible" exit="exit"
                  className="relative z-[10000] bg-white dark:bg-neutral-900 border border-stone-200/90 dark:border-white/10 rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl overflow-hidden"
               >
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setInfoData(null);
                    }}
                    className="absolute top-4 right-4 text-stone-500 hover:text-stone-900 dark:text-neutral-400 dark:hover:text-white bg-stone-100 dark:bg-white/5 hover:bg-stone-200 dark:hover:bg-white/10 p-2 rounded-full transition-colors z-50"
                    aria-label="Fechar"
                  >
                      <X size={24} />
                  </button>
                  
                  <h3 className="text-2xl font-serif text-stone-900 dark:text-white mb-4 pr-8">{infoData.title}</h3>
                  <div className="w-12 h-0.5 bg-brand-DEFAULT mx-auto mb-6" />
                  <div className="max-h-[60vh] overflow-y-auto">
                      <p className="text-stone-600 dark:text-neutral-300 leading-relaxed font-light text-base mb-8 text-left">
                          {infoData.desc}
                          <br/><br/>
                          <span className="text-stone-500 dark:text-neutral-500 text-sm block text-center mt-4 border-t border-stone-200/80 dark:border-white/5 pt-4">
                              Inclui suporte completo e equipamentos profissionais da EAREC.
                          </span>
                      </p>
                  </div>
                  <div className="bg-brand-DEFAULT/10 py-3 px-6 rounded-full inline-block border border-brand-DEFAULT/20">
                      <span className="text-brand-DEFAULT font-bold font-price text-lg">{infoData.price}</span>
                  </div>
               </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

    </section>
  );
};

// === SUB-COMPONENTS ===


const PriceTooltip = ({ value }: { value: number }) => (
    <div className="absolute -top-8 bg-neutral-800 text-white text-[10px] font-price font-bold px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10 shadow-xl">
        + R$ {value}
        <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 border-4 border-transparent border-t-neutral-800" />
    </div>
);

const ControlBtn = ({ onClick, icon: Icon, active }: any) => (
  <motion.button 
      whileHover={{ scale: 1.08, y: -1 }}
      whileTap={{ scale: 0.92 }}
      transition={{ type: "spring", stiffness: 450, damping: 25 }}
      onClick={onClick} 
      className={cn(
        "w-12 h-12 md:w-16 md:h-16 shrink-0 aspect-square flex items-center justify-center rounded-full transition-all border shadow-sm dark:shadow-lg",
        active 
          ? "bg-[#DC2626] text-white border-[#DC2626] shadow-[0_4px_15px_rgba(220,38,38,0.35)] dark:shadow-[0_0_20px_rgba(220,38,38,0.5)] cursor-pointer" 
          : "bg-stone-100 dark:bg-white/[0.04] border-stone-300 dark:border-white/10 text-stone-800 dark:text-neutral-300 hover:text-stone-950 dark:hover:text-white hover:bg-stone-200/90 dark:hover:bg-white/10 hover:border-stone-400 dark:hover:border-white/20 cursor-pointer"
      )}
  >
      <Icon size={24} strokeWidth={2.5} />
  </motion.button>
);

const ProductionControlItem = ({ icon: Icon, title, desc, value, setter, min, step = 1, unitLabel, index = 0 }: any) => {
    const isAdded = (value || 0) > 0;

    return (
        <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: index * 0.04 }}
            className={cn(
            "flex flex-col sm:flex-row items-center justify-between gap-4 p-4 sm:p-5 md:p-6 rounded-2xl md:rounded-3xl border transition-colors duration-200 relative overflow-hidden",
            isAdded 
                ? "bg-white dark:bg-[#181818] border-2 border-[#DC2626] shadow-[0_8px_30px_rgba(220,38,38,0.14)] dark:shadow-[0_8px_30px_rgba(220,38,38,0.25)] ring-2 ring-[#DC2626]/20" 
                : "bg-stone-50/90 dark:bg-white/[0.02] border border-stone-200/90 dark:border-white/5 hover:border-stone-300 dark:hover:border-white/10 hover:bg-white dark:hover:bg-white/[0.04]"
        )}>
            {/* Background Glow when active */}
            {isAdded && (
                <div className="absolute -left-10 top-0 w-32 h-full bg-brand-DEFAULT/10 blur-[50px] pointer-events-none" />
            )}

            <div className="flex items-center gap-4 w-full sm:w-auto relative z-10 flex-1">
                <div className={cn(
                    "p-3 rounded-2xl transition-colors shrink-0", 
                    isAdded ? "bg-[#DC2626]/15 text-[#DC2626] shadow-[0_0_15px_rgba(220,38,38,0.25)]" : "bg-stone-200/80 dark:bg-white/5 text-stone-600 dark:text-neutral-300"
                )}>
                    <Icon size={24} strokeWidth={1.5} />
                </div>
                <div className="text-left">
                    <h4 className="text-stone-900 dark:text-white font-bold text-base sm:text-lg leading-tight">{title}</h4>
                    <p className="text-xs sm:text-sm text-stone-500 dark:text-neutral-400 font-medium mt-1">{desc}</p>
                </div>
            </div>
            
            <div className="w-full sm:w-[185px] md:w-[210px] relative z-10 shrink-0">
                {!isAdded ? (
                    <button 
                        onClick={() => setter?.(min)}
                        className="w-full py-3 sm:py-2.5 bg-white hover:bg-[#DC2626] hover:text-white dark:bg-white/5 dark:hover:bg-white/10 text-stone-800 dark:text-white rounded-xl text-sm sm:text-base font-semibold transition-colors border border-stone-200 dark:border-white/10 flex justify-center items-center gap-2 shadow-sm"
                    >
                        <Plus size={18} /> Adicionar
                    </button>
                ) : (
                    <div className="flex items-center justify-between w-full bg-white dark:bg-black/40 rounded-2xl p-1.5 border border-stone-200 dark:border-white/10 shadow-sm">
                        <ControlBtn onClick={() => setter?.(value > min ? value - step : 0)} icon={Minus} />
                        <div className="text-center flex-1 px-1">
                            <span className="text-xl sm:text-2xl font-bold font-price text-stone-900 dark:text-white leading-none"><AnimatedNumber value={value} /></span>
                            <span className="block text-[10px] sm:text-xs text-stone-500 dark:text-neutral-400 uppercase font-semibold mt-0.5 tracking-wider truncate max-w-full">{unitLabel}</span>
                        </div>
                        <ControlBtn onClick={() => setter?.(value + step)} icon={Plus} active />
                    </div>
                )}
            </div>
        </motion.div>
    );
};

const ServiceCard = ({ active, onClick, onInfo, icon: Icon, title, price, composition, desc, highlight, index = 0, extraContent }: any) => (
    <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: index * 0.04 }}
        whileHover={{ scale: 1.025, y: -2 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        className={cn(
            "group relative flex flex-col items-center justify-between pt-7 pb-4 px-3 sm:pt-6 sm:pb-5 sm:px-5 md:p-6 rounded-2xl md:rounded-3xl border transition-colors duration-200 cursor-pointer text-center h-full min-h-[160px] sm:min-h-[190px] md:min-h-[220px] w-full box-border backdrop-blur-md overflow-hidden",
            active 
                ? "bg-white dark:bg-[#181818] border-2 border-[#DC2626] shadow-[0_8px_30px_rgba(220,38,38,0.18)] ring-2 ring-[#DC2626]/20" 
                : "bg-white/95 dark:bg-[#121212]/90 border border-stone-200/90 dark:border-white/[0.08] hover:border-stone-300 dark:hover:border-white/20 hover:bg-white dark:hover:bg-[#181818] shadow-[0_4px_20px_rgba(0,0,0,0.04)] dark:shadow-none"
        )}
    >
        {/* Tag / Ícone de Destaque "Popular" - Posicionado EXCLUSIVAMENTE à direita do card sem sobreposição */}
        {highlight && (
            <div className={cn(
                "absolute top-0 right-0 text-[8px] sm:text-[10px] md:text-[11px] font-bold px-2 sm:px-3 py-0.5 sm:py-1 uppercase tracking-wider z-20 rounded-bl-xl sm:rounded-bl-2xl rounded-tr-2xl md:rounded-tr-3xl transition-colors duration-200 flex items-center gap-1 shadow-sm",
                active 
                    ? "bg-[#DC2626] text-white shadow-[0_0_12px_rgba(220,38,38,0.5)]" 
                    : "bg-amber-500/15 dark:bg-amber-400/10 text-amber-800 dark:text-amber-300 border-b border-l border-amber-500/20"
            )}>
                <Sparkles size={10} className={active ? "text-white" : "text-amber-500 dark:text-amber-400"} />
                <span>Popular</span>
            </div>
        )}

        {/* Botão de Ajuda / Detalhes Rápidos - Posicionado à esquerda do card */}
        {onInfo && desc && (
            <button 
              className="absolute top-2 left-2 sm:top-3 sm:left-3 text-stone-400 hover:text-stone-800 dark:text-neutral-500 dark:hover:text-white transition-colors z-20 p-1 sm:p-1.5 hover:bg-stone-100 dark:hover:bg-white/10 rounded-full"
              onClick={(e) => {
                 e.stopPropagation();
                 onInfo({ title, desc, price });
              }}
              title="Ver detalhes do pacote"
            >
                <HelpCircle size={15} strokeWidth={2} className="sm:w-4 sm:h-4" />
            </button>
        )}

        {/* Indicador de Seleção Ativa (aparece nos cards sem a tag Popular) */}
        {!highlight && (
            <div className={cn(
                "absolute top-2.5 right-2.5 sm:top-3 sm:right-3 w-2 sm:w-2.5 h-2 sm:h-2.5 rounded-full transition-all duration-500 z-20",
                active ? "bg-[#DC2626] shadow-[0_0_10px_rgba(220,38,38,0.8)]" : "bg-stone-200 dark:bg-white/10"
            )} />
        )}
        
        <div className="w-full flex flex-col items-center">
            <div className={cn(
                "p-2.5 sm:p-3.5 md:p-4 rounded-xl sm:rounded-2xl mb-1.5 sm:mb-2 transition-colors duration-200",
                active 
                    ? "bg-[#DC2626]/10 dark:bg-[#DC2626]/20 text-[#DC2626] shadow-[0_0_20px_rgba(220,38,38,0.2)]" 
                    : "bg-stone-100 dark:bg-white/5 text-stone-700 dark:text-neutral-300 group-hover:bg-stone-200 dark:group-hover:bg-white/10 group-hover:text-stone-950 dark:group-hover:text-white"
            )}>
                <Icon size={22} strokeWidth={1.5} className="sm:w-7 sm:h-7" />
            </div>
            
            <div className="space-y-1 text-center px-0 sm:px-1 w-full mt-1 flex flex-col items-center">
                <h4 className={cn(
                    "text-xs sm:text-sm md:text-base font-semibold whitespace-normal leading-tight break-words transition-colors duration-300", 
                    active ? "text-stone-950 dark:text-white font-bold" : "text-stone-800 group-hover:text-stone-950 dark:text-neutral-200 dark:group-hover:text-white font-semibold"
                )}>
                    {title}
                </h4>
                
                {/* DESCRIÇÃO BREVE (COMPOSIÇÃO) - SÓ APARECE QUANDO ATIVO */}
                <AnimatePresence mode="wait">
                    {active && composition && (
                        <motion.p
                            initial={{ opacity: 0, height: 0, filter: 'blur(4px)' }}
                            animate={{ opacity: 1, height: "auto", filter: 'blur(0px)' }}
                            exit={{ opacity: 0, height: 0, filter: 'blur(4px)' }}
                            transition={{ duration: 0.3 }}
                            className="text-[11px] sm:text-xs md:text-sm text-brand-DEFAULT font-medium leading-normal pt-1"
                        >
                            {composition}
                        </motion.p>
                    )}
                </AnimatePresence>

                {/* Conteúdo Extra (Ex: Seletor Mobile vs Câmera quando ativo) */}
                {active && extraContent && (
                    <div className="w-full mt-2" onClick={(e) => e.stopPropagation()}>
                        {extraContent}
                    </div>
                )}
            </div>
        </div>

        <div className="w-full pt-2.5 sm:pt-3 border-t border-stone-200/90 dark:border-white/[0.08] mt-2.5 sm:mt-3">
            <p className={cn("text-xs sm:text-base md:text-lg font-bold font-price tracking-wide uppercase transition-colors duration-300", active ? "text-[#DC2626] dark:text-red-400 font-extrabold" : "text-stone-900 dark:text-neutral-100 group-hover:text-stone-950 dark:group-hover:text-white")}>
                {price}
            </p>
        </div>
    </motion.div>
);

const AddonCard = ({ label, price, icon: Icon, active, onClick, onInfo, desc, index = 0 }: any) => (
    <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: index * 0.04 }}
        whileHover={{ scale: 1.025, y: -2 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        className={cn(
            "cursor-pointer flex flex-col items-center justify-center p-4 sm:p-5 md:p-6 rounded-2xl md:rounded-3xl border transition-colors duration-200 select-none relative gap-2 sm:gap-3 h-full group box-border backdrop-blur-md min-h-[140px] sm:min-h-[160px]", 
            active 
                ? "bg-white dark:bg-[#181818] border-2 border-[#DC2626] shadow-[0_8px_30px_rgba(220,38,38,0.18)] ring-2 ring-[#DC2626]/20" 
                : "bg-white/95 dark:bg-[#121212]/90 border border-stone-200/90 dark:border-white/[0.08] hover:border-stone-300 dark:hover:border-white/20 hover:bg-white dark:hover:bg-[#181818] shadow-[0_4px_20px_rgba(0,0,0,0.04)] dark:shadow-none"
        )}
    >
        <button 
          className="absolute top-3 left-3 text-stone-400 hover:text-stone-700 dark:text-neutral-500 dark:hover:text-white transition-colors z-20 p-2 hover:bg-stone-100 dark:hover:bg-white/5 rounded-full"
          onClick={(e) => {
             e.stopPropagation();
             if (onInfo && desc) onInfo({ title: label, desc, price: formatCurrency(price) });
          }}
        >
            <HelpCircle size={18} strokeWidth={2} />
        </button>

        <div className={cn(
            "absolute top-3 right-3 w-6 h-6 rounded-full border flex items-center justify-center transition-all", 
            active ? "bg-[#DC2626] border-[#DC2626] shadow-[0_0_10px_rgba(220,38,38,0.6)]" : "border-stone-300 bg-stone-100 dark:border-white/15 dark:bg-black/30"
        )}>
            {active && <Check size={14} className="text-white" />}
        </div>

        <div className={cn(
            "p-3.5 sm:p-4 rounded-2xl mb-1 transition-colors duration-200", 
            active ? "bg-red-100 text-[#DC2626] dark:bg-white/20 dark:text-white" : "bg-stone-100 text-stone-600 dark:bg-white/5 dark:text-neutral-300 group-hover:bg-stone-200 dark:group-hover:bg-white/10 group-hover:text-stone-900 dark:group-hover:text-white"
        )}>
           <Icon size={26} strokeWidth={1.5} className="sm:w-7 sm:h-7" />
        </div>
        
        <div className="space-y-1 text-center px-0 sm:px-1 w-full">
            <p className={cn("text-xs sm:text-sm md:text-base font-semibold whitespace-normal leading-tight break-words", active ? "text-stone-900 dark:text-white font-bold" : "text-stone-800 dark:text-neutral-200 font-medium")}>{label}</p>
            <p className="text-xs sm:text-sm text-[#DC2626] dark:text-red-400 font-bold font-price bg-red-50 border border-red-100 dark:border-transparent dark:bg-brand-DEFAULT/10 py-1 px-3 rounded-full inline-block mt-1.5 whitespace-nowrap">
                + {formatCurrency(price)}
            </p>
        </div>
    </motion.div>
);

export default UpsellList;

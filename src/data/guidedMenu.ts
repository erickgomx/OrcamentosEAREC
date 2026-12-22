// ============================================================================
// EAREC AUDIOVISUAL - CARDÁPIO DO ORÇAMENTO GUIADO (guidedMenu.ts)
// ============================================================================
// Modelo "totem de autoatendimento": o cliente toca na ocasião (foto grande),
// escolhe um pacote (card com o que está incluso + preço) e personaliza com
// extras (+R$). Nada de árvore de perguntas: no máximo 3 toques até o resumo.
//
// Os PREÇOS NÃO SÃO DIGITADOS AQUI: cada card calcula o próprio valor rodando
// o PricingEngine sobre o estado que ele produz. Mudou o AppConfig, mudou aqui.
// ============================================================================

import { QuoteState } from '../types';

export type MenuCategoryId =
  | 'wedding'
  | 'fifteen'
  | 'parties'
  | 'family'
  | 'business'
  | 'studio'
  | 'builder';

export type MenuBadge = 'Recomendado' | 'Mais completo' | 'Econômico' | 'Promoção';

export interface MenuCategory {
  id: MenuCategoryId;
  title: string;
  subtitle: string;
  image: string;
  /** Estado usado apenas para exibir "a partir de R$ ..." quando o pacote começa zerado. */
  sampleFromState?: (base: QuoteState) => QuoteState;
}

export interface MenuItem {
  id: string;
  categoryId: MenuCategoryId;
  title: string;
  tagline: string;
  includes: string[];
  image: string;
  badge?: MenuBadge;
  /** 'from' = preço inicial (o cliente ainda escolhe formato/quantidade). */
  priceMode: 'fixed' | 'from';
  /** Gera o estado do orçamento para este pacote (com valores padrão). */
  build: (prev: QuoteState) => QuoteState;
  /** Reconhece se um estado existente corresponde a este pacote (restauração). */
  matches: (state: QuoteState) => boolean;
}

export const photo = (name: string) => encodeURI(`/fotos portifolio/${name}.webp`);

/** Estado limpo: zera extras e aplica o patch do pacote mantendo compatibilidade com o modo Completo. */
export const freshState = (prev: QuoteState, patch: Partial<QuoteState>): QuoteState => ({
  ...prev,
  hours: 2,
  qty: 8,
  videoQty: 0,
  addDrone: false,
  droneQty: 0,
  addRealTime: false,
  camCapHours: 0,
  mobileCapHours: 0,
  edit30sQty: 0,
  edit1minQty: 0,
  selectionMode: 'duration',
  commercialMode: undefined,
  videoDevice: 'mobile',
  mesversarioPlan: undefined,
  projectType: prev.projectType ?? 'personal',
  ...patch,
});

export const MENU_CATEGORIES: MenuCategory[] = [
  { id: 'wedding', title: 'Casamento', subtitle: 'Civil, cerimônia e pacotes completos', image: photo('Casamento (1)') },
  { id: 'fifteen', title: '15 Anos', subtitle: 'Making of, valsa e balada', image: photo('15 Anos (2)') },
  { id: 'parties', title: 'Festas e Eventos', subtitle: 'Aniversário, chá, formatura e mais', image: photo('Corporativo (1)') },
  { id: 'family', title: 'Família e Fé', subtitle: 'Batizado, culto e mêsversário', image: photo('Batizado (3)') },
  { id: 'business', title: 'Para Empresas', subtitle: 'Fotos e vídeos para sua marca', image: photo('Comida (1)') },
  { id: 'studio', title: 'Estúdio', subtitle: 'Ensaio ou gravação no nosso estúdio', image: photo('Joias (1)') },
  {
    id: 'builder',
    title: 'Monte o Seu',
    subtitle: 'Escolha item por item',
    image: photo('Passeios (1)'),
    sampleFromState: (base) =>
      freshState(base, {
        category: 'video_production',
        serviceId: 'custom_bundle',
        selectionMode: 'quantity',
        qty: 0,
        projectType: 'personal',
        edit30sQty: 1,
      }),
  },
];

const isSocial = (s: QuoteState, id: QuoteState['serviceId']) => s.category === 'social' && s.serviceId === id;

export const MENU_ITEMS: MenuItem[] = [
  // ---------------------------------------------------------------- CASAMENTO
  {
    id: 'wedding_civil',
    categoryId: 'wedding',
    title: 'Casamento Civil',
    tagline: 'Para o momento no cartório',
    includes: ['Até 2h de cobertura', 'Até 13 fotos editadas'],
    image: photo('Casamento (3)'),
    badge: 'Econômico',
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'wedding', serviceId: 'wedding_civil' }),
    matches: (s) => s.category === 'wedding' && s.serviceId === 'wedding_civil',
  },
  {
    id: 'wedding_base',
    categoryId: 'wedding',
    title: 'Cerimônia',
    tagline: 'Religiosa ou civil, do início ao fim',
    includes: ['2h de cobertura', 'Até 80 fotos editadas'],
    image: photo('Casamento (2)'),
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'wedding', serviceId: 'wedding_base' }),
    matches: (s) => s.category === 'wedding' && s.serviceId === 'wedding_base',
  },
  {
    id: 'wedding_classic',
    categoryId: 'wedding',
    title: 'Pacote Clássico',
    tagline: 'Ensaio antes + o grande dia',
    includes: ['Ensaio pré-wedding (10 fotos)', 'Cerimônia (até 80 fotos)', '2h de cobertura'],
    image: photo('Casamento (4)'),
    badge: 'Recomendado',
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'wedding', serviceId: 'wedding_classic' }),
    matches: (s) => s.category === 'wedding' && s.serviceId === 'wedding_classic',
  },
  {
    id: 'wedding_romance',
    categoryId: 'wedding',
    title: 'Pacote Romance',
    tagline: 'Inclui a preparação dos noivos',
    includes: ['Ensaio pré-wedding (10 fotos)', 'Making of (10 fotos)', 'Cerimônia (até 80 fotos)'],
    image: photo('Casamento (1)'),
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'wedding', serviceId: 'wedding_romance' }),
    matches: (s) => s.category === 'wedding' && s.serviceId === 'wedding_romance',
  },
  {
    id: 'wedding_essence',
    categoryId: 'wedding',
    title: 'Mais Essência',
    tagline: 'Tudo do Romance + vídeo do casamento',
    includes: ['Pré-wedding + Making of', 'Cerimônia (até 80 fotos)', '1 vídeo incluso (celular ou câmera)'],
    image: photo('Casamento (4)'),
    badge: 'Mais completo',
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'wedding', serviceId: 'wedding_essence' }),
    matches: (s) => s.category === 'wedding' && s.serviceId === 'wedding_essence',
  },

  // ------------------------------------------------------------------ 15 ANOS
  {
    id: 'fifteen_reduced',
    categoryId: 'fifteen',
    title: '15 Anos Essencial',
    tagline: 'O principal da festa',
    includes: ['2h de cobertura', 'Até 45 fotos editadas'],
    image: photo('15 Anos (4)'),
    badge: 'Econômico',
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'social', serviceId: 'fifteen_reduced' }),
    matches: (s) => isSocial(s, 'fifteen_reduced'),
  },
  {
    id: 'fifteen',
    categoryId: 'fifteen',
    title: '15 Anos Completo',
    tagline: 'Making of, recepção, valsa e balada',
    includes: ['2h de cobertura', 'Até 80 fotos editadas', 'Estética editorial'],
    image: photo('15 Anos (1)'),
    badge: 'Recomendado',
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'social', serviceId: 'fifteen' }),
    matches: (s) => isSocial(s, 'fifteen'),
  },

  // --------------------------------------------------------- FESTAS E EVENTOS
  {
    id: 'birthday',
    categoryId: 'parties',
    title: 'Aniversário',
    tagline: 'Sorrisos e momentos espontâneos',
    includes: ['2h de cobertura', 'Galeria digital de fotos'],
    image: photo('15 Anos (2)'),
    badge: 'Recomendado',
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'social', serviceId: 'birthday' }),
    matches: (s) => isSocial(s, 'birthday'),
  },
  {
    id: 'cha_revelacao',
    categoryId: 'parties',
    title: 'Chá Revelação',
    tagline: 'A surpresa registrada na hora certa',
    includes: ['2h de cobertura', 'Galeria digital de fotos'],
    image: photo('Batizado (3)'),
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'social', serviceId: 'cha_revelacao' }),
    matches: (s) => isSocial(s, 'cha_revelacao'),
  },
  {
    id: 'graduation',
    categoryId: 'parties',
    title: 'Formatura',
    tagline: 'Fotógrafo acompanhando o formando',
    includes: ['Colação de grau + baile', '4h de cobertura'],
    image: photo('15 Anos (3)'),
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'social', serviceId: 'graduation', hours: 4 }),
    matches: (s) => isSocial(s, 'graduation'),
  },
  {
    id: 'social_party',
    categoryId: 'parties',
    title: 'Festa',
    tagline: 'Confraternização, comemoração ou festa',
    includes: ['2h de cobertura', 'Galeria digital de fotos'],
    image: photo('15 Anos (4)'),
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'social', serviceId: 'social_party' }),
    matches: (s) => isSocial(s, 'social_party'),
  },
  {
    id: 'social_event',
    categoryId: 'parties',
    title: 'Evento',
    tagline: 'Palestra, inauguração ou encontro',
    includes: ['2h de cobertura', 'Galeria digital de fotos'],
    image: photo('Corporativo (4)'),
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'social', serviceId: 'social_event' }),
    matches: (s) => isSocial(s, 'social_event'),
  },
  {
    id: 'social_video',
    categoryId: 'parties',
    title: 'Só Vídeo',
    tagline: 'Vídeo editado do seu evento',
    includes: ['Gravado no celular ou câmera', 'Ideal para redes sociais'],
    image: photo('Corporativo (3)'),
    priceMode: 'from',
    build: (p) => freshState(p, { category: 'social', serviceId: 'social_video', selectionMode: 'quantity', qty: 1 }),
    matches: (s) => isSocial(s, 'social_video'),
  },

  // ------------------------------------------------------------- FAMÍLIA E FÉ
  {
    id: 'baptism',
    categoryId: 'family',
    title: 'Batizado e Religioso',
    tagline: 'Batizados, cultos e missas',
    includes: ['2h de cobertura', 'Até 15 fotos editadas'],
    image: photo('Batizado (1)'),
    badge: 'Recomendado',
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'social', serviceId: 'baptism' }),
    matches: (s) => isSocial(s, 'baptism'),
  },
  {
    id: 'mesversario_single',
    categoryId: 'family',
    title: 'Mêsversário',
    tagline: 'Um ensaio para comemorar o mês',
    includes: ['1 ensaio', '10 fotos digitais'],
    image: photo('Batizado (3)'),
    priceMode: 'fixed',
    build: (p) =>
      freshState(p, {
        category: 'social',
        serviceId: 'mesversario',
        selectionMode: 'quantity',
        qty: 10,
        mesversarioPlan: 'single',
        commercialMode: 'studio',
      }),
    matches: (s) => isSocial(s, 'mesversario') && s.mesversarioPlan !== 'annual',
  },
  {
    id: 'mesversario_annual',
    categoryId: 'family',
    title: 'Mêsversário Anual',
    tagline: 'Acompanhe o primeiro ano todo',
    includes: ['Ensaios mensais', '10 fotos digitais por mês', 'Em até 10x de R$ 300'],
    image: photo('Batizado (4)'),
    badge: 'Mais completo',
    priceMode: 'fixed',
    build: (p) =>
      freshState(p, {
        category: 'social',
        serviceId: 'mesversario',
        selectionMode: 'quantity',
        qty: 10,
        mesversarioPlan: 'annual',
        commercialMode: 'studio',
      }),
    matches: (s) => isSocial(s, 'mesversario') && s.mesversarioPlan === 'annual',
  },

  // ------------------------------------------------------------ PARA EMPRESAS
  {
    id: 'comm_photo',
    categoryId: 'business',
    title: 'Fotos',
    tagline: 'Produtos, pratos, equipe ou espaço',
    includes: ['Alta resolução', 'Mínimo de 8 fotos'],
    image: photo('Comida (5)'),
    priceMode: 'from',
    build: (p) =>
      freshState(p, { category: 'commercial', serviceId: 'comm_photo', selectionMode: 'quantity', qty: 8, commercialMode: 'on_location' }),
    matches: (s) => s.category === 'commercial' && s.serviceId === 'comm_photo',
  },
  {
    id: 'comm_video',
    categoryId: 'business',
    title: 'Vídeo para Redes',
    tagline: 'Reels e TikTok que vendem',
    includes: ['Vídeo vertical editado', 'Celular ou câmera'],
    image: photo('Barbearia (1)'),
    priceMode: 'from',
    build: (p) =>
      freshState(p, { category: 'commercial', serviceId: 'comm_video', selectionMode: 'quantity', qty: 1, commercialMode: 'on_location' }),
    matches: (s) => s.category === 'commercial' && s.serviceId === 'comm_video',
  },
  {
    id: 'comm_combo',
    categoryId: 'business',
    title: 'Combo Foto + Vídeo',
    tagline: 'O kit completo para suas redes',
    includes: ['10 fotos tratadas', '1 vídeo Reel', 'Celular ou câmera'],
    image: photo('Comida (1)'),
    badge: 'Recomendado',
    priceMode: 'from',
    build: (p) =>
      freshState(p, {
        category: 'commercial',
        serviceId: 'comm_combo',
        selectionMode: 'quantity',
        qty: 10,
        videoQty: 1,
        commercialMode: 'on_location',
      }),
    matches: (s) => s.category === 'commercial' && s.serviceId === 'comm_combo',
  },

  // ------------------------------------------------------------------ ESTÚDIO
  {
    id: 'studio_7',
    categoryId: 'studio',
    title: 'Pack 7 Fotos',
    tagline: 'Ensaio rápido no estúdio',
    includes: ['7 fotos editadas', 'Sem taxa de deslocamento'],
    image: photo('Joias (2)'),
    badge: 'Promoção',
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'studio', serviceId: 'studio_photo', selectionMode: 'quantity', qty: 7 }),
    matches: (s) => s.category === 'studio' && s.serviceId === 'studio_photo' && s.qty === 7,
  },
  {
    id: 'studio_13',
    categoryId: 'studio',
    title: 'Pack 13 Fotos',
    tagline: 'Mais variedade de poses e looks',
    includes: ['13 fotos editadas', 'Sem taxa de deslocamento'],
    image: photo('Joias (3)'),
    badge: 'Recomendado',
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'studio', serviceId: 'studio_photo', selectionMode: 'quantity', qty: 13 }),
    matches: (s) => s.category === 'studio' && s.serviceId === 'studio_photo' && s.qty === 13,
  },
  {
    id: 'studio_free',
    categoryId: 'studio',
    title: 'Mais Fotos (14+)',
    tagline: 'Acima de 13 fotos, escolha quantas quiser',
    includes: ['Fotos editadas por unidade', 'Sem taxa de deslocamento'],
    image: photo('Joias (4)'),
    priceMode: 'from',
    build: (p) => freshState(p, { category: 'studio', serviceId: 'studio_photo', selectionMode: 'quantity', qty: 14 }),
    matches: (s) => s.category === 'studio' && s.serviceId === 'studio_photo' && s.qty !== 7 && s.qty !== 13,
  },
  {
    id: 'studio_video',
    categoryId: 'studio',
    title: 'Gravação em Vídeo',
    tagline: 'Podcast, curso ou institucional',
    includes: ['2h de gravação com câmera', 'Sem taxa de deslocamento'],
    image: photo('Corporativo (4)'),
    priceMode: 'fixed',
    build: (p) => freshState(p, { category: 'studio', serviceId: 'studio_video', selectionMode: 'duration' }),
    matches: (s) => s.category === 'studio' && s.serviceId === 'studio_video',
  },

  // -------------------------------------------------------------- MONTE O SEU
  {
    id: 'builder',
    categoryId: 'builder',
    title: 'Monte o Seu',
    tagline: 'Toque em + Adicionar nos itens que precisar',
    includes: ['Fotos, gravação, edição e drone', 'Tabela pessoal ou empresa'],
    image: photo('Passeios (1)'),
    priceMode: 'from',
    build: (p) =>
      freshState(p, {
        category: 'video_production',
        serviceId: 'custom_bundle',
        selectionMode: 'quantity',
        qty: 0,
      }),
    matches: (s) => s.category === 'video_production',
  },
];

export const getItemsByCategory = (id: MenuCategoryId) => MENU_ITEMS.filter((i) => i.categoryId === id);
export const getMenuItem = (id: string | null | undefined) => MENU_ITEMS.find((i) => i.id === id);
export const getCategory = (id: MenuCategoryId | null | undefined) => MENU_CATEGORIES.find((c) => c.id === id);
export const findItemForState = (state: QuoteState) =>
  state.category ? MENU_ITEMS.find((i) => i.matches(state)) : undefined;

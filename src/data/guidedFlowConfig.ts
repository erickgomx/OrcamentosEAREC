// ============================================================================
// EAREC AUDIOVISUAL - ÁRVORE BINÁRIA DO ORÇAMENTO GUIADO
// ============================================================================
// Regra de ouro: no máximo 2 opções por tela, sem excesso de informação.
// Cobre 100% das 6 categorias e todos os pacotes do AppConfig.PRICING_TABLE.
// ============================================================================

import { AppConfig } from '../config/AppConfig';
import { PricingEngine } from '../core/PricingEngine';
import { QuoteState, ServiceId } from '../types';

export type GuidedStepId =
  // Escolha de categoria (sempre 2 em 2)
  | 'category_group'
  | 'personal_group'
  | 'event_group'
  | 'business_group'
  | 'custom_group'
  // Casamento (sempre 2 em 2)
  | 'wedding_scope'
  | 'wedding_ceremony'
  | 'wedding_complete_tier'
  | 'wedding_classic_romance'
  | 'wedding_essence_device'
  | 'wedding_duration'
  // Social (sempre 2 em 2)
  | 'social_group'
  | 'social_party_type'
  | 'social_bday_15'
  | 'social_15_tier'
  | 'social_cha_festa'
  | 'social_festa_evento'
  | 'social_special_type'
  | 'social_mes_rel'
  | 'social_grad_vid'
  | 'social_mesversario_plan'
  | 'social_mesversario_location'
  | 'social_video_device'
  | 'social_video_qty'
  | 'social_mode'
  | 'social_duration'
  | 'social_photo_qty'
  // Comercial (sempre 2 em 2)
  | 'commercial_service'
  | 'commercial_single'
  | 'commercial_location'
  | 'commercial_video_device'
  | 'commercial_qty'
  // Estúdio (sempre 2 em 2)
  | 'studio_type'
  | 'studio_photo_pack'
  | 'studio_video_duration'
  // Modular
  | 'production_type'
  | 'production_builder'
  // Adicionais compatíveis
  | 'addons';

export interface GuidedOption<T = string> {
  value: T;
  label: string;
  subtitle: string;
  priceHint?: string;
}

export function getVideoAddonUnitPrice(state: QuoteState): number {
  return PricingEngine.getVideoUnitPrice(state.category, state.serviceId, state.videoDevice);
}

export function getStepTitle(step: GuidedStepId, state: QuoteState): { title: string; subtitle?: string } {
  switch (step) {
    case 'category_group':
      return { title: 'Qual é o tipo do seu projeto?' };
    case 'personal_group':
      return { title: 'Onde vai ser o registro?' };
    case 'event_group':
      return { title: 'Qual é a ocasião?' };
    case 'business_group':
      return { title: 'O que você procura?' };
    case 'custom_group':
      return { title: 'Como prefere montar?' };

    case 'wedding_scope':
      return { title: 'Qual tipo de cobertura?' };
    case 'wedding_ceremony':
      return { title: 'Qual cerimônia?' };
    case 'wedding_complete_tier':
      return { title: 'Com ou sem vídeo incluso?' };
    case 'wedding_classic_romance':
      return { title: 'Qual pacote de fotos?' };
    case 'wedding_essence_device':
      return { title: 'Vídeo incluso em qual formato?' };
    case 'wedding_duration':
      return { title: 'Tempo de cobertura', subtitle: '2h já inclusas no pacote' };

    case 'social_group':
      return { title: 'Qual tipo de evento?' };
    case 'social_party_type':
      return { title: 'Qual celebração?' };
    case 'social_bday_15':
      return { title: 'Aniversário ou 15 Anos?' };
    case 'social_15_tier':
      return { title: 'Qual pacote de 15 Anos?' };
    case 'social_cha_festa':
      return { title: 'Qual evento?' };
    case 'social_festa_evento':
      return { title: 'Festa ou evento?' };
    case 'social_special_type':
      return { title: 'Qual serviço social?' };
    case 'social_mes_rel':
      return { title: 'Mêsversário ou religioso?' };
    case 'social_grad_vid':
      return { title: 'Formatura ou só vídeo?' };
    case 'social_mesversario_plan':
      return { title: 'Avulso ou anual?' };
    case 'social_mesversario_location':
      return { title: 'Onde será o ensaio?' };
    case 'social_video_device':
      return { title: 'Mobile ou câmera?' };
    case 'social_video_qty':
      return { title: 'Quantos vídeos?' };
    case 'social_mode':
      return { title: 'Por tempo ou por fotos?' };
    case 'social_duration':
      return {
        title: 'Quantas horas?',
        subtitle: state.serviceId === 'graduation' ? '4h base inclusas' : '2h base inclusas',
      };
    case 'social_photo_qty':
      return { title: 'Quantas fotos?', subtitle: 'Mínimo de 8 fotos' };

    case 'commercial_service':
      return { title: 'Foto, vídeo ou os dois?' };
    case 'commercial_single':
      return { title: 'Apenas foto ou apenas vídeo?' };
    case 'commercial_location':
      return { title: 'Onde será a produção?' };
    case 'commercial_video_device':
      return { title: 'Mobile ou câmera?' };
    case 'commercial_qty':
      return {
        title:
          state.serviceId === 'comm_video'
            ? 'Quantos vídeos?'
            : state.serviceId === 'comm_combo'
            ? 'Ajuste seu combo'
            : 'Quantas fotos?',
      };

    case 'studio_type':
      return { title: 'Foto ou vídeo no estúdio?' };
    case 'studio_photo_pack':
      return { title: 'Qual pack de fotos?' };
    case 'studio_video_duration':
      return { title: 'Quantas horas de gravação?', subtitle: '2h base inclusas' };

    case 'production_type':
      return { title: 'Pessoal ou empresa (PJ)?' };
    case 'production_builder':
      return { title: 'Monte seu pacote' };

    case 'addons':
      return { title: 'Quer adicionar algo?', subtitle: 'Opcional — apenas extras compatíveis' };
  }
}

export const SOCIAL_SERVICE_SUMMARIES: Record<ServiceId, { label: string; subtitle: string; priceHint: string }> = {
  birthday: {
    label: AppConfig.PRICING_TABLE.social.birthday.label,
    subtitle: '2h + Galeria digital',
    priceHint: `R$ ${AppConfig.PRICING_TABLE.social.birthday.base}`,
  },
  fifteen: {
    label: AppConfig.PRICING_TABLE.social.fifteen.label,
    subtitle: '2h (até 80 fotos)',
    priceHint: `R$ ${AppConfig.PRICING_TABLE.social.fifteen.base}`,
  },
  fifteen_reduced: {
    label: AppConfig.PRICING_TABLE.social.fifteen_reduced.label,
    subtitle: '2h (até 45 fotos)',
    priceHint: `R$ ${AppConfig.PRICING_TABLE.social.fifteen_reduced.base}`,
  },
  cha_revelacao: {
    label: AppConfig.PRICING_TABLE.social.cha_revelacao.label,
    subtitle: '2h + Galeria digital',
    priceHint: `R$ ${AppConfig.PRICING_TABLE.social.cha_revelacao.base}`,
  },
  mesversario: {
    label: AppConfig.PRICING_TABLE.social.mesversario.label,
    subtitle: 'Avulso ou anual',
    priceHint: `A partir de R$ ${AppConfig.PRICING_TABLE.social.mesversario.base}`,
  },
  graduation: {
    label: AppConfig.PRICING_TABLE.social.graduation.label,
    subtitle: 'Colação + Baile (4h)',
    priceHint: `R$ ${AppConfig.PRICING_TABLE.social.graduation.base}`,
  },
  baptism: {
    label: AppConfig.PRICING_TABLE.social.baptism.label,
    subtitle: '2h (até 15 fotos)',
    priceHint: `R$ ${AppConfig.PRICING_TABLE.social.baptism.base}`,
  },
  social_party: {
    label: AppConfig.PRICING_TABLE.social.social_party.label,
    subtitle: '2h + Galeria digital',
    priceHint: `R$ ${AppConfig.PRICING_TABLE.social.social_party.base}`,
  },
  social_event: {
    label: AppConfig.PRICING_TABLE.social.social_event.label,
    subtitle: '2h + Galeria digital',
    priceHint: `R$ ${AppConfig.PRICING_TABLE.social.social_event.base}`,
  },
  social_video: {
    label: 'Vídeo Social',
    subtitle: 'Mobile ou câmera',
    priceHint: `A partir de R$ ${AppConfig.PRICING_TABLE.social.social_video.unitMobile}`,
  },
  wedding_civil: { label: '', subtitle: '', priceHint: '' },
  wedding_base: { label: '', subtitle: '', priceHint: '' },
  wedding_classic: { label: '', subtitle: '', priceHint: '' },
  wedding_romance: { label: '', subtitle: '', priceHint: '' },
  wedding_essence: { label: '', subtitle: '', priceHint: '' },
  comm_photo: { label: '', subtitle: '', priceHint: '' },
  comm_video: { label: '', subtitle: '', priceHint: '' },
  comm_combo: { label: '', subtitle: '', priceHint: '' },
  studio_photo: { label: '', subtitle: '', priceHint: '' },
  studio_video: { label: '', subtitle: '', priceHint: '' },
  edit_only: { label: '', subtitle: '', priceHint: '' },
  cam_cap: { label: '', subtitle: '', priceHint: '' },
  mobile_cap: { label: '', subtitle: '', priceHint: '' },
  drone: { label: '', subtitle: '', priceHint: '' },
  custom_bundle: { label: '', subtitle: '', priceHint: '' },
  custom_project: { label: '', subtitle: '', priceHint: '' },
};

// ============================================================================
// EAREC AUDIOVISUAL - MOTOR MATEMÁTICO DE PRECIFICAÇÃO (PricingEngine.ts)
// ============================================================================
// Olá, dev do futuro! 👋
// Esta classe é o motor financeiro e matemático da EAREC.
// 
// PRINCÍPIOS ARQUITETURAIS:
// 1. Single Responsibility Principle (SRP): esta classe lida exclusivamente com cálculo.
//    Não toca no DOM, não faz fetch de rede e não altera o estado do React.
// 2. Pure Functions & Determinismo: dadas as mesmas entradas (`QuoteState` + `PricingContext`),
//    ela sempre retorna exatamente o mesmo `PricingResult` com breakdown centavo por centavo.
// 3. Estratégia por Categoria: cada nicho (Casamento, Social, Comercial, Estúdio, Produção)
//    possui sua própria função especializada de cálculo.
// ============================================================================

import { AppConfig } from "../config/AppConfig";
import { PricingContext, PricingResult, QuoteState, PriceBreakdownItem } from "../types";

/**
 * PricingEngine
 * -------------
 * Classe responsável puramente pela lógica matemática de precificação.
 * Recebe o Estado (O que o usuário escolheu) e o Contexto (Regras de preço atuais/Admin)
 * e retorna o Resultado calculado.
 * 
 * Princípio: SRP (Single Responsibility Principle) - Esta classe só muda se a matemática mudar.
 */
export class PricingEngine {

  /**
   * Retorna o valor unitário do vídeo adicional/profissional de acordo com categoria e serviço.
   * - Mobile: R$ 350 (padrão; nota de R$ 400 para coberturas acima de 3h–4h).
   * - Câmera:
   *   - Casamento: R$ 1.000
   *   - 15 Anos / 15 Anos Reduzido: R$ 850 (drone separado: R$ 250)
   *   - Chá Revelação: R$ 750
   *   - Demais categorias sociais / padrão: R$ 600
   */
  static getVideoUnitPrice(category: QuoteState['category'], serviceId: QuoteState['serviceId'], videoDevice?: QuoteState['videoDevice']): number {
    if (videoDevice !== 'camera') return 350;
    if (category === 'wedding') return 1000;
    if (category === 'social' && (serviceId === 'fifteen' || serviceId === 'fifteen_reduced')) return 850;
    if (category === 'social' && serviceId === 'cha_revelacao') return 750;
    return 600;
  }

  /**
   * Método principal de cálculo.
   * Centraliza o fluxo de roteamento de cálculo e aplicação de adicionais transversais.
   */
  static calculate(state: QuoteState, context: PricingContext): PricingResult {
    const { category } = state;
    
    let result: PricingResult = {
      totalPrice: 0,
      breakdown: [],
      currency: 'BRL'
    };

    // Roteamento de Estratégia de Precificação por Categoria
    switch (category) {
      case 'wedding':
        result = this.calculateWedding(state, context);
        break;
      case 'social':
        result = this.calculateSocial(state, context);
        break;
      case 'commercial':
        result = this.calculateCommercial(state, context);
        break;
      case 'studio':
        result = this.calculateStudio(state, context);
        break;
      case 'video_production':
        result = this.calculateProduction(state, context);
        break;
      case 'custom':
        // Projeto personalizado: valor sob consulta (inicia em 0)
        result = {
          totalPrice: AppConfig.PRICING_TABLE.custom.custom_project.base,
          breakdown: [{ label: AppConfig.PRICING_TABLE.custom.custom_project.label, value: 0, type: 'base' }],
          currency: 'BRL'
        };
        break;
    }

    // Cálculos Globais (Frete e Adicionais Transversais como Drone e Tempo Real)
    result = this.applyAddonsAndFreight(state, context, result);

    return result;
  }

  // --- ESTRATÉGIAS ESPECÍFICAS POR CATEGORIA ---

  /**
   * Cálculo para a categoria CASAMENTOS (Wedding)
   * Pacotes: Civil (350), Base (650), Clássico (900), Romance (1150) e Mais Essência (1750, inclui 1 vídeo).
   * Horas extras acima de 2h: +R$ 250/h.
   * Vídeos adicionais opcionais: Câmera (R$ 1.000) ou Mobile (R$ 350).
   */
  private static calculateWedding(state: QuoteState, ctx: PricingContext): PricingResult {
    const { serviceId, hours } = state;
    const table = AppConfig.PRICING_TABLE.wedding;
    const breakdown: PriceBreakdownItem[] = [];
    let total = 0;

    // Base Price Lookup
    let baseVal = 0;
    let baseLabel = "";

    // Mapeamento seguro (Type Guarded no runtime)
    const key = serviceId as keyof typeof table;
    if (table[key] && 'base' in table[key]) {
        // @ts-ignore
        baseVal = table[key].base;
        // @ts-ignore
        baseLabel = table[key].label;
    }

    total += baseVal;
    if (serviceId === 'wedding_essence') {
      const isCam = state.videoDevice === 'camera';
      const deviceName = isCam ? 'Câmera' : 'Mobile';
      breakdown.push({ label: `${baseLabel} (1 Vídeo ${deviceName} Incluso)`, value: baseVal, type: 'base' });
    } else {
      breakdown.push({ label: baseLabel, value: baseVal, type: 'base' });
    }

    // Horas Extras (Regra: Acima de 2h, +250/h)
    // Nota: Em casamentos, normalmente pacotes são fechados, mas mantemos a lógica caso o user altere
    if (state.selectionMode === 'duration' && hours > 2) {
      const extraHoursVal = (hours - 2) * 250;
      total += extraHoursVal;
      breakdown.push({ label: `Horas Extras (+${hours - 2}h)`, value: extraHoursVal, type: 'addon' });
    }

    // Adicional opcional de vídeo no Casamento (seja mobile ou câmera)
    // No Pacote Mais Essência, 1 vídeo já está incluso no valor base; videoQty representa vídeos adicionais/extras.
    const { videoQty, videoDevice } = state;
    if (videoQty && videoQty > 0) {
      const isCam = videoDevice === 'camera';
      const videoUnitPrice = this.getVideoUnitPrice('wedding', serviceId, videoDevice);
      const videoTotal = videoQty * videoUnitPrice;
      total += videoTotal;
      const videoLabel = serviceId === 'wedding_essence'
        ? `Vídeos Extras Casamento (${isCam ? 'Câmera' : 'Mobile'}) x${videoQty}`
        : `Vídeo Casamento (${isCam ? 'Câmera' : 'Mobile'}) x${videoQty}`;
      breakdown.push({
        label: videoLabel,
        value: videoTotal,
        type: 'addon'
      });
    }

    return { totalPrice: total, breakdown, currency: 'BRL' };
  }

  /**
   * Cálculo para EVENTOS SOCIAIS
   * Cobre: Aniversários, Festas, Religioso/Cultos, 15 Anos, Formaturas e Vídeos Sociais.
   * Suporta tanto cobrança por Duração (tempo de cobertura) quanto por Quantidade de Fotos (mínimo 8 fotos a R$ 25).
   */
  private static calculateSocial(state: QuoteState, ctx: PricingContext): PricingResult {
    const { serviceId, hours, qty, selectionMode, videoQty, videoDevice } = state;
    const table = AppConfig.PRICING_TABLE.social;
    const breakdown: PriceBreakdownItem[] = [];
    let total = 0;

    if (serviceId === 'mesversario') {
      const isAnnual = state.mesversarioPlan === 'annual';
      const val = isAnnual ? table.mesversario.annualPrice : table.mesversario.base;
      total += val;
      breakdown.push({
        label: isAnnual ? 'Mêsversário — Pacote Anual (10x de R$ 300,00/mês)' : 'Mêsversário — Avulso (10 fotos digitais)',
        value: val,
        type: 'base'
      });
    } else if (serviceId === 'graduation') {
      // Formatura: 4h inclusas (R$ 800), horas extras a R$ 250/h
      total += table.graduation.base;
      breakdown.push({ label: table.graduation.label, value: table.graduation.base, type: 'base' });
      
      if (state.selectionMode === 'duration' && hours > table.graduation.hoursIncluded) {
         const extraVal = (hours - table.graduation.hoursIncluded) * table.graduation.hourPrice;
         if (extraVal > 0) {
             total += extraVal;
             breakdown.push({ label: `Horas Extras (+${hours - table.graduation.hoursIncluded}h)`, value: extraVal, type: 'addon' });
         }
      }
    } else if (serviceId === 'social_video') {
      // Cobertura exclusiva em vídeo para eventos sociais (Mobile R$ 350 vs Câmera R$ 600)
      const isCam = videoDevice === 'camera';
      const unitVal = isCam ? table.social_video.unitCamera : table.social_video.unitMobile;
      const count = Math.max(1, qty || 1);
      const val = count * unitVal;
      total += val;
      breakdown.push({
        label: `Vídeo Social (${isCam ? 'Câmera' : 'Mobile'}) x${count}`,
        value: val,
        type: 'base'
      });
    } else {
      // Birthday / Fifteen / Fifteen Reduced / Chá Revelação / Baptism / Party / Event
      let ref;
      if (serviceId === 'baptism') ref = table.baptism;
      else if (serviceId === 'fifteen') ref = table.fifteen;
      else if (serviceId === 'fifteen_reduced') ref = table.fifteen_reduced;
      else if (serviceId === 'cha_revelacao') ref = table.cha_revelacao;
      else if (serviceId === 'social_party') ref = table.social_party;
      else if (serviceId === 'social_event') ref = table.social_event;
      else ref = table.birthday; // Default
      
      if (selectionMode === 'duration') {
        // Modo Duração: 2 horas inclusas
        total += ref.base;
        breakdown.push({ label: `${ref.label} (Base 2h)`, value: ref.base, type: 'base' });
        
        if (hours > ref.hoursIncluded) {
          const extraHoursVal = (hours - ref.hoursIncluded) * ref.hourPrice;
          total += extraHoursVal;
          breakdown.push({ label: `Horas Extras (+${hours - ref.hoursIncluded}h)`, value: extraHoursVal, type: 'addon' });
        }
      } else {
        // Cobrança por foto: Mínimo geral de 8 fotos a R$ 25 cada
        const photoQty = Math.max(8, qty || 8);
        const val = photoQty * ctx.photoUnitPrice;
        total += val;
        breakdown.push({ label: `${ref.label} (${photoQty} Fotos - Mínimo 8)`, value: val, type: 'base' });
      }
    }

    // Adicional opcional de vídeo no Social (seja mobile ou câmera)
    if (serviceId !== 'social_video' && videoQty && videoQty > 0) {
      const isCam = videoDevice === 'camera';
      const videoUnitPrice = this.getVideoUnitPrice('social', serviceId, videoDevice);
      const videoTotal = videoQty * videoUnitPrice;
      total += videoTotal;
      breakdown.push({
        label: `Vídeo Social (${isCam ? 'Câmera' : 'Mobile'}) x${videoQty}`,
        value: videoTotal,
        type: 'addon'
      });
    }

    return { totalPrice: total, breakdown, currency: 'BRL' };
  }

  /**
   * Cálculo para a categoria COMERCIAL (Empresas, Marcas e Restaurantes)
   * - Apenas Fotos: Mínimo 8 fotos a R$ 20 cada.
   * - Apenas Vídeo: Mobile R$ 350 ou Câmera R$ 600 por vídeo editado.
   * - Pacote Combo Foto + Vídeo: 10 fotos tratadas + 1 vídeo comercial (Mobile R$ 600 / Câmera R$ 850).
   *   Fotos extras: +R$ 20 cada. Vídeos extras: +R$ 350 (mobile) / +R$ 600 (câmera).
   */
  private static calculateCommercial(state: QuoteState, ctx: PricingContext): PricingResult {
    const { serviceId, qty, videoQty } = state; // videoQty usado apenas no combo
    const table = AppConfig.PRICING_TABLE.commercial;
    const breakdown: PriceBreakdownItem[] = [];
    let total = 0;

    if (serviceId === 'comm_photo') {
      // FIX: Mínimo geral de 8 fotos a R$ 20 cada
      const photoQty = Math.max(8, qty || 8);
      const val = photoQty * table.comm_photo.unit;
      total += val;
      breakdown.push({ label: `${table.comm_photo.label} (${photoQty}x)`, value: val, type: 'base' });
    }
    else if (serviceId === 'comm_video') {
      const isCamera = state.videoDevice === 'camera';
      const unitPrice = isCamera ? (table.comm_video.unitCamera || 600) : (table.comm_video.unitMobile || 350);
      const val = qty * unitPrice;
      total += val;
      const deviceName = isCamera ? 'Câmera' : 'Mobile';
      breakdown.push({ label: `Vídeo Comercial ${deviceName} (${qty}x)`, value: val, type: 'base' });
    }
    else if (serviceId === 'comm_combo') {
      const isCamera = state.videoDevice === 'camera';
      const baseVal = isCamera ? (table.comm_combo.videoBaseCamera || 850) : (table.comm_combo.videoBaseMobile || 600);
      const deviceName = isCamera ? 'Câmera' : 'Mobile';
      total += baseVal;
      breakdown.push({ label: `Pacote Comercial ${deviceName} (10F + 1V)`, value: baseVal, type: 'base' });

      // 2. Fotos Extras (Acima de 10)
      if (qty > 10) {
          const extraPhotos = qty - 10;
          const photoPrice = table.comm_photo.unit; // 20
          const val = extraPhotos * photoPrice;
          total += val;
          breakdown.push({ label: `Fotos Extras (+${extraPhotos})`, value: val, type: 'addon' });
      }

      // 3. Vídeos Extras (Acima de 1)
      if (videoQty > 1) {
          const extraVideos = videoQty - 1;
          const extraVideoPrice = isCamera ? (table.comm_video.unitCamera || 600) : (table.comm_video.unitMobile || 350);
          const val = extraVideos * extraVideoPrice;
          total += val;
          breakdown.push({ label: `Vídeos Extras ${deviceName} (+${extraVideos})`, value: val, type: 'addon' });
      }
    }

    return { totalPrice: total, breakdown, currency: 'BRL' };
  }

  /**
   * Cálculo para SESSÕES EM ESTÚDIO PRÓPRIO
   * - Ensaio Fotográfico: Pacote promocional de 7 fotos (R$ 150) ou 13 fotos (R$ 250); outras quantidades a R$ 25/foto.
   * - Vídeo em Estúdio: Base 2h com câmera a R$ 350; horas adicionais a R$ 175/h.
   * - Edições de vídeo no estúdio: vídeos de até 30s (+R$ 150/un) e vídeos de até 1 min (+R$ 250/un).
   */
  private static calculateStudio(state: QuoteState, ctx: PricingContext): PricingResult {
    const { serviceId, qty, hours, selectionMode } = state;
    const table = AppConfig.PRICING_TABLE.studio;
    const breakdown: PriceBreakdownItem[] = [];
    let total = 0;

    if (selectionMode === 'quantity') {
      if (serviceId === 'studio_photo') {
        const photoQty = Math.max(7, qty || 7);
        let val = 0;
        let labelDesc = "";
        if (photoQty === 7) {
          val = 150;
          labelDesc = `${table.studio_photo.label} (7 fotos - Desconto R$ 150)`;
        } else if (photoQty === 13) {
          val = 250;
          labelDesc = `${table.studio_photo.label} (13 fotos - Promoção R$ 250)`;
        } else {
          val = photoQty * 25;
          labelDesc = `${table.studio_photo.label} (${photoQty} fotos - R$ 25/un)`;
        }
        total += val;
        breakdown.push({ label: labelDesc, value: val, type: 'base' });
      } else {
        total += table.studio_video.base;
        breakdown.push({ label: `${table.studio_video.label} (2h com Câmera)`, value: table.studio_video.base, type: 'base' });
      }
    } else {
      const baseHour = table.studio_video.base; // Valor fixo para locação de estúdio com câmera (350)
      total += baseHour;
      breakdown.push({ label: `Gravação de Vídeo com Câmera no Estúdio (2h)`, value: baseHour, type: 'base' });
      
      if (hours > 2) {
        const extraVal = (hours - 2) * table.studio_video.hourPrice; // 175
        total += extraVal;
        breakdown.push({ label: `Horas Extras (+${hours - 2}h)`, value: extraVal, type: 'addon' });
      }

      // Adicionais de Edição de Vídeo no Estúdio
      const { edit30sQty = 0, edit1minQty = 0 } = state;
      if (edit30sQty > 0) {
        const edit30sTotal = edit30sQty * 150;
        total += edit30sTotal;
        breakdown.push({ label: `Edição de Vídeo (Até 30s) x${edit30sQty}`, value: edit30sTotal, type: 'addon' });
      }
      if (edit1minQty > 0) {
        const edit1minTotal = edit1minQty * 250;
        total += edit1minTotal;
        breakdown.push({ label: `Edição de Vídeo (Até 1 min) x${edit1minQty}`, value: edit1minTotal, type: 'addon' });
      }
    }

    return { totalPrice: total, breakdown, currency: 'BRL' };
  }

  /**
   * Cálculo para PRODUÇÃO AUDIOVISUAL MODULAR (Sob Demanda)
   * Permite montar livremente itens de captação (câmera, mobile), edição e drone.
   * Aplica tabela corporativa/PJ diferenciada se `projectType === 'commercial'`.
   */
  private static calculateProduction(state: QuoteState, ctx: PricingContext): PricingResult {
    const { camCapHours = 0, mobileCapHours = 0, edit30sQty = 0, edit1minQty = 0, droneQty = 0, qty = 0 } = state;
    const table = AppConfig.PRICING_TABLE.video_production;
    const breakdown: PriceBreakdownItem[] = [];
    let total = 0;
    
    const isPJ = state.projectType === 'commercial';

    // Fotos Avulsas
    if (qty > 0) {
      const unitPrice = isPJ ? 30 : table.photo_cap.unit;
      const val = qty * unitPrice;
      total += val;
      breakdown.push({ label: `${table.photo_cap.label} (${qty}x)`, value: val, type: 'base' });
    }

    // Horas de Captação com Câmera Cinema (Base 2h)
    if (camCapHours > 0) { 
      const basePrice = isPJ ? 600 : table.cam_cap.base;
      const hourPrice = isPJ ? 300 : table.cam_cap.hourPrice;
      total += basePrice; 
      breakdown.push({ label: `${table.cam_cap.label} (Base 2h)`, value: basePrice, type: 'base' }); 
      if (camCapHours > 2) {
          const extraVal = (camCapHours - 2) * hourPrice;
          total += extraVal;
          breakdown.push({ label: `${table.cam_cap.label} Extras (+${camCapHours - 2}h)`, value: extraVal, type: 'addon' });
      }
    }

    // Horas de Captação com Celular / Mobile (Base 2h)
    if (mobileCapHours > 0) { 
      const basePrice = isPJ ? 300 : table.mobile_cap.base;
      const hourPrice = isPJ ? 150 : table.mobile_cap.hourPrice;
      total += basePrice; 
      breakdown.push({ label: `${table.mobile_cap.label} (Base 2h)`, value: basePrice, type: 'base' }); 
      if (mobileCapHours > 2) {
          const extraVal = (mobileCapHours - 2) * hourPrice;
          total += extraVal;
          breakdown.push({ label: `${table.mobile_cap.label} Extras (+${mobileCapHours - 2}h)`, value: extraVal, type: 'addon' });
      }
    }
    
    // Edição de Reels / TikTok (Até 30 segundos)
    if (edit30sQty > 0) {
      const unitPrice = isPJ ? 180 : table.edit_30s.unit;
      const val = edit30sQty * unitPrice;
      total += val;
      breakdown.push({ label: `${table.edit_30s.label} (${edit30sQty}x)`, value: val, type: 'base' });
    }

    // Edição de Vídeo Completo (Até 1 minuto)
    if (edit1minQty > 0) {
      const unitPrice = isPJ ? 300 : table.edit_1min.unit;
      const val = edit1minQty * unitPrice;
      total += val;
      breakdown.push({ label: `${table.edit_1min.label} (${edit1minQty}x)`, value: val, type: 'base' });
    }

    // Drone can also be added here directly
    if (droneQty > 0) {
      const unitPrice = isPJ ? 300 : table.drone.unit;
      const val = droneQty * unitPrice;
      total += val;
      breakdown.push({ label: `${table.drone.label} (${droneQty} baterias)`, value: val, type: 'base' });
    }

    return { totalPrice: total, breakdown, currency: 'BRL' };
  }

  // --- CÁLCULOS GLOBAIS (ADICIONAIS TRANSVERSAIS E LOGÍSTICA) ---

  /**
   * Aplica adicionais que podem ser anexados a múltiplos pacotes:
   * 1. Drone (+ R$ 250)
   * 2. Envio de Fotos Tratadas em Tempo Real (+ R$ 600, ou R$ 300 p/ Comercial)
   * 3. Cálculo de frete/deslocamento: 2x a distância em km * pricePerKm (isento em estúdio)
   */
  private static applyAddonsAndFreight(state: QuoteState, ctx: PricingContext, currentResult: PricingResult): PricingResult {
    const { category, addDrone, addRealTime, commercialMode } = state;
    const { distance, pricePerKm, isQuickMode, includeFreight } = ctx;
    
    // 1. Drone (Se aplicável à categoria)
    // Regra: Drone disponível para Wedding e Social. 
    // Para Comercial, disponível APENAS se NÃO for Estúdio.
    const isCommercialStudio = category === 'commercial' && commercialMode === 'studio';
    
    if (addDrone && !isCommercialStudio && (category === 'wedding' || category === 'social' || category === 'commercial')) {
       const dronePrice = AppConfig.PRICING_TABLE.video_production.drone.unit;
       currentResult.totalPrice += dronePrice;
       currentResult.breakdown.push({ label: AppConfig.TEXTS.LABELS.ADD_DRONE, value: dronePrice, type: 'addon' });
    }

    // 2. Fotos em Tempo Real (Aplicável a Wedding, Social e Commercial)
    if (addRealTime && (category === 'wedding' || category === 'social' || category === 'commercial' || (category === 'video_production'))) {
       let realtimePrice;
       
       if (category === 'commercial') {
           realtimePrice = AppConfig.PRICING_TABLE.commercial.realtime.fixed; // 300
       } else {
           // Usamos o preço base configurado no objeto 'wedding' como referência padrão (R$ 600)
           realtimePrice = AppConfig.PRICING_TABLE.wedding.realtime.fixed;
       }
       
       const realtimeLabel = AppConfig.TEXTS.LABELS.ADD_REALTIME;
       
       currentResult.totalPrice += realtimePrice;
       currentResult.breakdown.push({ label: realtimeLabel, value: realtimePrice, type: 'addon' });
    }

    // 3. Frete / Deslocamento
    // Regra: Estúdio é SEMPRE isento, independente de distância ou modo. Edição também.
    // Se for comercial ou mêsversário em modo ESTÚDIO, também é isento.
    const isMesversarioStudio = category === 'social' && state.serviceId === 'mesversario' && commercialMode === 'studio';
    const isExemptFromTravel = category === 'studio' || state.serviceId === 'edit_only' || isCommercialStudio || isMesversarioStudio;
    
    // SÓ ADICIONA FRETE SE O CONTEXTO PERMITIR (includeFreight)
    // Isso garante que no modo de configuração o valor exibido seja apenas dos serviços
    if (includeFreight && !isExemptFromTravel) {
      // CORREÇÃO: Prioridade para distância real > 0.
      if (distance > 0) {
        // Cálculo Normal: Ida e Volta (2x a distância)
        const freight = (distance * 2 * pricePerKm);
        currentResult.totalPrice += freight;
        currentResult.breakdown.push({ label: `Deslocamento (${distance}km x2)`, value: freight, type: 'freight' });
      } else if (isQuickMode) {
        // Modo Rápido sem local definido: "A consultar" (Valor 0, mas com label específico)
        currentResult.breakdown.push({ label: "Deslocamento (A consultar)", value: 0, type: 'freight' });
      } else {
        // Modo normal sem distância (ainda não calculou ou é perto da base)
        currentResult.breakdown.push({ label: "Deslocamento", value: 0, type: 'freight' });
      }
    } 
    // Se for Estúdio, explicitamente não adiciona nada ao breakdown, resultando em custo 0.

    return currentResult;
  }
}

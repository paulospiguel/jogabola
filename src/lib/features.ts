/**
 * Feature flags do JogaBola MVP.
 *
 * Controla a superfície visível da app sem apagar código.
 * Para activar uma feature, muda o valor para `true` aqui
 * (ou sobrepõe via env var numa fase posterior).
 *
 * Regra dos 3 toques: após registo, o capitão deve conseguir
 * marcar jogo → convocar → ver lista sem passar por nenhuma
 * feature desactivada.
 */
export const FEATURES = {
  /**
   * Tabela de rankings da equipa / liga.
   * Off no MVP — requer dados suficientes para ser credível.
   */
  rankings: false,

  // Both event views already offer chat to authorised participants (ADR 0002).
  eventChat: true,

  /**
   * Chat entre jogadores (mensagens directas).
   * Off no MVP.
   */
  playerChat: false,

  /**
   * Sistema de multas automáticas por falta.
   * Off no MVP — tóxico para o utilizador casual no dia 1.
   */
  fines: false,

  /**
   * Balanceador de equipas por IA.
   * Off no MVP — depende de ratings reais (Fase 2).
   */
  teamBalancer: false,

  /**
   * Histórico de época (temporadas anteriores).
   * Off no MVP.
   */
  seasonHistory: false,

  /**
   * Área "Clube": calendário competitivo, épocas e adversários (ADR 0004/0005).
   * On no piloto AI Club OS; autorização sempre verificada no servidor.
   */
  clubCalendar: true,
} as const;

export type FeatureKey = keyof typeof FEATURES;

/**
 * Helper para verificar se uma feature está activa.
 * Uso: `isEnabled("rankings")`
 */
export function isEnabled(feature: FeatureKey): boolean {
  return FEATURES[feature];
}

// Presentation only. Server Actions check membership and attendance on each request.
export function eventChatState({
  eligible,
  teaser,
  enabled = FEATURES.eventChat,
}: {
  eligible: boolean;
  teaser: boolean;
  enabled?: boolean;
}) {
  if (!enabled) return "hidden";
  if (eligible) return "available";
  return teaser ? "locked" : "hidden";
}

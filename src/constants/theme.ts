/**
 * Paleta principal: creme #FFFDF2 e verde-sálvia #A3B18A.
 * O verde-sálvia escuro mantém boa legibilidade em textos e ícones.
 */
export const colors = {
  primary: '#A3B18A',
  primaryDark: '#40523D',
  primarySoft: '#EEF2E8',
  choco: '#604443',
  bg: '#FFFDF2',
  card: '#FFFFFF',
  text: '#352824',
  muted: '#76635D',
  border: '#EDE4DA',
  success: '#2E7D32',
  successSoft: '#E9F5EA',
  danger: '#B3261E',
  dangerSoft: '#FCEBEA',
  warning: '#9A4A00',
  warningSoft: '#FFF1E0',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const radius = 16;
export const radiusSm = 12;

/** Largura máxima do conteúdo: em telas largas (web/tablet) as telas ficam centralizadas e compactas. */
export const LARGURA_MAXIMA = 640;

export const sombraSuave = {
  shadowColor: '#604443',
  shadowOpacity: 0.07,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 2,
};

/** Estilo de cada tela dentro dos navegadores: fundo creme + coluna central de largura limitada. */
export const estiloCena = {
  backgroundColor: colors.bg,
  width: '100%' as const,
  maxWidth: LARGURA_MAXIMA,
  alignSelf: 'center' as const,
};

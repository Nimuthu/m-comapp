// Design tokens: keep colours, spacing and typography consistent across screens.
// Colours come from the Hercey web store (leaf green + the dark green of the logo).
export const colors = {
  primary: '#8BC34A', // Hercey leaf green: buttons, highlights
  primaryDark: '#4A7C23', // links and icons on light backgrounds (readable contrast)
  primarySoft: '#EEF6E4', // tinted backgrounds: icon circles, selected states
  brand: '#1E3A2B', // logo green: headings and text on green buttons
  background: '#FBFAF8',
  surface: '#FFFFFF',
  border: '#E0E0E0',
  text: '#1A1D20',
  textMuted: '#6C757D',
  placeholder: '#9AA0A6',
  danger: '#C62828',
  dangerSoft: '#FDECEA',
  success: '#2E7D32',
  successSoft: '#EDF7ED',
  warning: '#8A5300', // "waiting" states, e.g. an order not packed yet
  warningSoft: '#FFF3DF',
  info: '#1565C0', // "in progress" states, e.g. an order being packed
  infoSoft: '#E8F1FB',
  white: '#FFFFFF',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const fontSize = { sm: 12, md: 14, base: 16, lg: 18, xl: 24, xxl: 30 } as const;

// Rubik is the font of the Hercey website; loaded once in src/app/_layout.tsx.
export const fonts = {
  regular: 'Rubik_400Regular',
  medium: 'Rubik_500Medium',
  semiBold: 'Rubik_600SemiBold',
  bold: 'Rubik_700Bold',
} as const;

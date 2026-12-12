// Design tokens: keep colours, spacing and typography consistent across screens.
export const colors = {
  primary: '#2563EB',
  background: '#FFFFFF',
  surface: '#F3F4F6',
  text: '#111827',
  textMuted: '#6B7280',
  danger: '#DC2626',
  success: '#16A34A',
} as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;

export const fontSize = { sm: 12, md: 14, lg: 18, xl: 24 } as const;

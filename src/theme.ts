/**
 * Design tokens. Mirrors the AgentClip web dashboard: white base, blue accent,
 * minimal and information-dense.
 */

export const colors = {
  background: '#ffffff',
  surface: '#f6f8fa',
  card: '#ffffff',
  border: '#e2e8f0',
  text: '#0f172a',
  textMuted: '#64748b',
  accent: '#2563eb',
  accentSoft: '#dbeafe',
  danger: '#dc2626',
  success: '#16a34a',
  pill: '#eef2ff',
  pillText: '#3730a3',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  pill: 999,
} as const;

export const typography = {
  title: { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  heading: { fontSize: 16, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  caption: { fontSize: 13, color: colors.textMuted },
} as const;

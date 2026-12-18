export type AppTheme = 'dark' | 'light';

export const ANALYTIC_COLORS = {
  dark: {
    bgCanvas: '#0B0F17',
    bgMain: '#0B0F17',
    bgSurface: '#111622',
    bgControl: '#182030',
    bgElevated: '#182030',
    bgTableTotal: '#151C2C',
    bgTooltip: '#0F172A',
    borderSubtle: '#1E293B',
    borderStrong: '#334155',
    textPrimary: '#F1F5F9',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    accentBlue: '#3B82F6',
    accentTeal: '#10B981',
    accentPositive: '#10B981',
    accentAmber: '#F59E0B',
    accentRed: '#EF4444',
    gridline: 'rgba(255, 255, 255, 0.05)',
  },
  light: {
    bgCanvas: '#F8FAFC',
    bgMain: '#F8FAFC',
    bgSurface: '#FFFFFF',
    bgControl: '#F1F5F9',
    bgElevated: '#F1F5F9',
    bgTableTotal: '#F1F5F9',
    bgTooltip: '#0F172A',
    borderSubtle: '#E2E8F0',
    borderStrong: '#CBD5E1',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    accentBlue: '#2563EB',
    accentTeal: '#059669',
    accentPositive: '#059669',
    accentAmber: '#D97706',
    accentRed: '#DC2626',
    gridline: 'rgba(15, 23, 42, 0.06)',
  }
};

export const THRESHOLDS = {
  EXCELLENT: 105,
  TARGET: 100,
  ACCEPTABLE: 90,
  CRITICAL: 80
};

export function getComplianceStatus(pct: number | null): {
  label: string;
  variant: 'success' | 'acceptable' | 'warning' | 'critical' | 'neutral';
  colorHex: string;
} {
  if (pct === null || isNaN(pct)) {
    return { label: 'Sin dato', variant: 'neutral', colorHex: '#64748B' };
  }
  if (pct >= THRESHOLDS.EXCELLENT) {
    return { label: 'Superávit', variant: 'success', colorHex: '#10B981' };
  }
  if (pct >= THRESHOLDS.TARGET) {
    return { label: 'En meta', variant: 'success', colorHex: '#10B981' };
  }
  if (pct >= THRESHOLDS.ACCEPTABLE) {
    return { label: 'En rango', variant: 'acceptable', colorHex: '#3B82F6' };
  }
  if (pct >= THRESHOLDS.CRITICAL) {
    return { label: 'Atención', variant: 'warning', colorHex: '#F59E0B' };
  }
  return { label: 'Crítico', variant: 'critical', colorHex: '#EF4444' };
}

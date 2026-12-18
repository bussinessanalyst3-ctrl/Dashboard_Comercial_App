export type AppTheme = 'light' | 'dark';

export const IBCS_PALETTE = {
  revenue: '#1D4ED8',
  revenueHover: '#1E40AF',
  volume: '#0D9488',
  reference: '#94A3B8',
  pareto: '#D97706',
  categorical: ['#1D4ED8', '#0D9488', '#D97706', '#4F46E5', '#64748B'] as const,
  semantic: {
    positive: {
      text: '#15803D',
      bg: '#DCFCE7',
      bar: '#16A34A',
    },
    warning: {
      text: '#B45309',
      bg: '#FEF3C7',
      bar: '#D97706',
    },
    negative: {
      text: '#B91C1C',
      bg: '#FEE2E2',
      bar: '#DC2626',
    },
    neutral: {
      text: '#334155',
      bg: '#F1F5F9',
      bar: '#2563EB',
    },
  },
};

export const ANALYTIC_COLORS = {
  light: {
    bgCanvas: '#F4F6F9',
    bgMain: '#F4F6F9',
    bgSurface: '#FFFFFF',
    bgControl: '#FFFFFF',
    bgElevated: '#F8FAFC',
    bgTableTotal: '#F1F5F9',
    bgTooltip: '#FFFFFF',
    borderSubtle: '#E2E8F0',
    borderStrong: '#CBD5E1',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    accentBlue: '#1D4ED8',
    accentTeal: '#0D9488',
    accentPositive: '#16A34A',
    accentAmber: '#D97706',
    accentRed: '#DC2626',
    referenceSlate: '#94A3B8',
    gridline: '#F1F5F9',
  },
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
    accentTeal: '#14B8A6',
    accentPositive: '#10B981',
    accentAmber: '#F59E0B',
    accentRed: '#EF4444',
    referenceSlate: '#94A3B8',
    gridline: 'rgba(255, 255, 255, 0.05)',
  },
};

export const THRESHOLDS = {
  EXCELLENT: 105,
  TARGET: 100,
  ATTENTION: 85,
  ACCEPTABLE: 85,
  CRITICAL: 85,
};

export function getComplianceStatus(pct: number | null): {
  label: string;
  variant: 'success' | 'acceptable' | 'warning' | 'critical' | 'neutral';
  colorHex: string;
  textHex: string;
  bgHex: string;
  barHex: string;
} {
  if (pct === null || isNaN(pct)) {
    return {
      label: 'Sin dato',
      variant: 'neutral',
      colorHex: IBCS_PALETTE.semantic.neutral.text,
      textHex: IBCS_PALETTE.semantic.neutral.text,
      bgHex: IBCS_PALETTE.semantic.neutral.bg,
      barHex: IBCS_PALETTE.semantic.neutral.bar,
    };
  }
  if (pct >= THRESHOLDS.TARGET) {
    return {
      label: pct >= THRESHOLDS.EXCELLENT ? 'Superávit' : 'En meta',
      variant: 'success',
      colorHex: IBCS_PALETTE.semantic.positive.bar,
      textHex: IBCS_PALETTE.semantic.positive.text,
      bgHex: IBCS_PALETTE.semantic.positive.bg,
      barHex: IBCS_PALETTE.semantic.positive.bar,
    };
  }
  if (pct >= THRESHOLDS.ATTENTION) {
    return {
      label: 'Atención',
      variant: 'warning',
      colorHex: IBCS_PALETTE.semantic.warning.bar,
      textHex: IBCS_PALETTE.semantic.warning.text,
      bgHex: IBCS_PALETTE.semantic.warning.bg,
      barHex: IBCS_PALETTE.semantic.warning.bar,
    };
  }
  return {
    label: 'Crítico',
    variant: 'critical',
    colorHex: IBCS_PALETTE.semantic.negative.bar,
    textHex: IBCS_PALETTE.semantic.negative.text,
    bgHex: IBCS_PALETTE.semantic.negative.bg,
    barHex: IBCS_PALETTE.semantic.negative.bar,
  };
}

import React from 'react';
import { RotateCcw, Inbox } from 'lucide-react';

export const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #CBD5E1',
  borderRadius: '6px',
  color: '#0F172A',
  fontSize: '12px',
  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)'
};

export const CHART_TOOLTIP_LABEL_STYLE: React.CSSProperties = {
  color: '#0F172A',
  marginBottom: '4px',
  fontWeight: 600
};

export const CHART_GRID_STROKE = '#F1F5F9';

export const CHART_CURSOR_FILL = 'rgba(15, 23, 42, 0.03)';

interface AnalyticsEmptyStateProps {
  message?: string;
  onResetFilters?: () => void;
  compact?: boolean;
}

export const AnalyticsEmptyState: React.FC<AnalyticsEmptyStateProps> = ({
  message = 'Sin resultados para los filtros seleccionados.',
  onResetFilters,
  compact = false
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-7 px-4' : 'py-12 px-6'
      }`}
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]">
        <Inbox className="h-4 w-4" />
      </div>
      <p className="mt-2.5 max-w-sm text-xs font-medium text-[#475569]">{message}</p>
      {onResetFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-3 inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-medium text-[#0F172A] hover:border-[#1D4ED8] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3 w-3 text-[#1D4ED8]" />
          <span>Restablecer filtros</span>
        </button>
      )}
    </div>
  );
};

export const AnalyticsTableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({
  rows = 6,
  cols = 6
}) => (
  <div className="divide-y divide-[#F1F5F9]">
    {Array.from({ length: rows }).map((_, rIdx) => (
      <div
        key={rIdx}
        className="grid gap-3 px-3.5 py-2.5"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cols }).map((__, cIdx) => (
          <div
            key={cIdx}
            className={`h-3.5 animate-pulse rounded bg-[#E2E8F0] ${
              cIdx === 0 ? 'w-3/4' : 'ml-auto w-1/2'
            }`}
          />
        ))}
      </div>
    ))}
  </div>
);

import React from 'react';
import { RotateCcw, Inbox } from 'lucide-react';

export const CHART_TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: '#0F172A',
  border: '1px solid #334155',
  borderRadius: '6px',
  color: '#F1F5F9',
  fontSize: '12px',
  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)'
};

export const CHART_TOOLTIP_LABEL_STYLE: React.CSSProperties = {
  color: '#94A3B8',
  marginBottom: '4px',
  fontWeight: 500
};

export const CHART_GRID_STROKE = 'rgba(255, 255, 255, 0.05)';

interface AnalyticsEmptyStateProps {
  message?: string;
  onResetFilters?: () => void;
  compact?: boolean;
}

export const AnalyticsEmptyState: React.FC<AnalyticsEmptyStateProps> = ({
  message = 'No se encontraron registros para los filtros seleccionados.',
  onResetFilters,
  compact = false
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-7 px-4' : 'py-12 px-6'
      }`}
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#1E293B] bg-[#182030] text-[#64748B]">
        <Inbox className="h-4 w-4" />
      </div>
      <p className="mt-2.5 max-w-sm text-xs text-[#94A3B8]">{message}</p>
      {onResetFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-3 inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[#1E293B] bg-[#182030] px-3 text-xs font-medium text-[#F1F5F9] hover:border-[#3B82F6]/50 hover:bg-[#1E293B] transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3 w-3 text-[#3B82F6]" />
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
  <div className="divide-y divide-[#1E293B]">
    {Array.from({ length: rows }).map((_, rIdx) => (
      <div key={rIdx} className="grid gap-3 px-3.5 py-2.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((__, cIdx) => (
          <div
            key={cIdx}
            className={`h-3.5 animate-pulse rounded bg-[#182030] ${cIdx === 0 ? 'w-3/4' : 'ml-auto w-1/2'}`}
          />
        ))}
      </div>
    ))}
  </div>
);

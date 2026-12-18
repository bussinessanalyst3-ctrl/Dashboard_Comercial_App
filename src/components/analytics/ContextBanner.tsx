import React from 'react';
import { CommercialKPIs, FilterState } from '../../types/commercial';
import {
  formatPeriodDisplay,
  formatGuaranies,
  formatTons,
  formatPercent
} from '../../services/dataNormalizer';

interface ContextBannerProps {
  filters: FilterState;
  kpis: CommercialKPIs;
  totalVentasRecords: number;
  supabaseConnected: boolean;
}

export const ContextBanner: React.FC<ContextBannerProps> = ({
  filters,
  kpis,
  totalVentasRecords
}) => {
  const cFact = kpis.cumplimientoFacturacion;

  const statusDotColor =
    kpis.ventasFacturacion === 0
      ? 'bg-[#64748B]'
      : cFact !== null && cFact >= 100
      ? 'bg-[#10B981]'
      : cFact !== null && cFact >= 90
      ? 'bg-[#3B82F6]'
      : cFact !== null && cFact >= 80
      ? 'bg-[#F59E0B]'
      : 'bg-[#EF4444]';

  const periodLabel =
    filters.periodo === 'TODOS'
      ? 'Todos los períodos'
      : formatPeriodDisplay(filters.periodo);

  const buildSummary = (): string => {
    if (kpis.ventasFacturacion === 0) {
      return `${periodLabel} · Sin registros de ventas para los filtros activos.`;
    }

    const diffPrefix = kpis.diferenciaFacturacion > 0 ? '+' : '';
    const diffFormatted = `${diffPrefix}${formatGuaranies(kpis.diferenciaFacturacion, true)}`;
    const parts: string[] = [
      periodLabel,
      `Cumplimiento de facturación ${formatPercent(cFact)} (${diffFormatted} vs. meta)`,
      `Volumen ${formatTons(kpis.ventasToneladas, 2)} (${formatPercent(kpis.cumplimientoToneladas)} meta)`
    ];

    if (filters.zona !== 'TODAS') {
      parts.push(`Zona ${filters.zona}`);
    }
    if (filters.producto !== 'TODOS') {
      parts.push(`Línea ${filters.producto}`);
    }

    return parts.join(' · ');
  };

  const summaryText = buildSummary();

  return (
    <div className="flex min-h-[34px] items-center justify-between gap-3 rounded-[8px] border border-[#1E293B] bg-[#111622] px-3 py-1.5 text-xs">
      <div className="flex items-center gap-2 min-w-0">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusDotColor}`} />
        <p
          title={summaryText}
          className="truncate text-xs text-[#94A3B8] tabular-nums"
        >
          <span className="font-medium text-[#F1F5F9]">{periodLabel}</span>
          <span className="mx-1.5 text-[#334155]">·</span>
          <span>{summaryText.slice(periodLabel.length + 3)}</span>
        </p>
      </div>

      <span className="hidden md:inline-block shrink-0 text-[11px] text-[#64748B] tabular-nums">
        {totalVentasRecords.toLocaleString('es-PY')} registros
      </span>
    </div>
  );
};

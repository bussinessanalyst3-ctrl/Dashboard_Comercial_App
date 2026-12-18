import React from 'react';
import { CommercialKPIs } from '../../types/commercial';
import {
  formatGuaranies,
  formatTons,
  formatPercent,
  formatInteger
} from '../../services/dataNormalizer';

interface SecondaryKpiBarProps {
  kpis: CommercialKPIs;
  isProductFiltered: boolean;
}

export const SecondaryKpiBar: React.FC<SecondaryKpiBarProps> = ({ kpis, isProductFiltered }) => {
  const avgPricePerTon =
    kpis.ventasToneladas > 0 ? Math.round(kpis.ventasFacturacion / kpis.ventasToneladas) : 0;
  const avgSalesPerRoute =
    kpis.totalRutas > 0 ? Math.round(kpis.ventasFacturacion / kpis.totalRutas) : 0;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-[8px] border border-[#1E293B] bg-[#111622] px-3.5 py-3">
        <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#94A3B8]">
          Volumen Físico
        </div>
        <div className="mt-1 text-xl font-semibold text-[#F1F5F9] tabular-nums">
          {formatTons(kpis.ventasToneladas, 2)}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#94A3B8] tabular-nums">
          <span>Meta: {formatTons(kpis.objetivoToneladas, 2)}</span>
          <span className={(kpis.cumplimientoToneladas || 0) >= 100 ? 'text-[#10B981] font-medium' : 'text-[#EF4444] font-medium'}>
            {formatPercent(kpis.cumplimientoToneladas)}
          </span>
        </div>
      </div>

      <div className="rounded-[8px] border border-[#1E293B] bg-[#111622] px-3.5 py-3">
        <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#94A3B8]">
          Cobertura de Clientes
        </div>
        <div className="mt-1 text-xl font-semibold text-[#F1F5F9] tabular-nums">
          {isProductFiltered ? 'N/A' : formatPercent(kpis.cumplimientoCobertura)}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#94A3B8] tabular-nums">
          <span>{isProductFiltered ? 'Nivel ruta / zona' : `${formatInteger(kpis.clientesReales)} / ${formatInteger(kpis.coberturaPlanificada)}`}</span>
        </div>
      </div>

      <div className="rounded-[8px] border border-[#1E293B] bg-[#111622] px-3.5 py-3">
        <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#94A3B8]">
          Valor / Tonelada
        </div>
        <div className="mt-1 text-xl font-semibold text-[#F1F5F9] tabular-nums">
          {formatGuaranies(avgPricePerTon, true)}
        </div>
        <div className="mt-1.5 text-[11px] text-[#64748B]">Precio medio efectivo</div>
      </div>

      <div className="rounded-[8px] border border-[#1E293B] bg-[#111622] px-3.5 py-3">
        <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#94A3B8]">
          Promedio por Ruta
        </div>
        <div className="mt-1 text-xl font-semibold text-[#F1F5F9] tabular-nums">
          {formatGuaranies(avgSalesPerRoute, true)}
        </div>
        <div className="mt-1.5 text-[11px] text-[#64748B] tabular-nums">
          {formatInteger(kpis.totalRutas)} rutas · {formatInteger(kpis.totalSupervisores)} supervisores
        </div>
      </div>
    </div>
  );
};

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

  const tonCompliance = kpis.cumplimientoToneladas ?? 0;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
          Despacho Físico
        </div>
        <div className="mt-1 text-xl font-semibold text-[#0F172A] tabular-nums">
          {formatTons(kpis.ventasToneladas, 2)}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
          <span>Meta: {formatTons(kpis.objetivoToneladas, 2)}</span>
          <span
            className={`rounded-[4px] px-1.5 py-0.5 font-semibold ${
              tonCompliance >= 100
                ? 'bg-[#DCFCE7] text-[#15803D]'
                : tonCompliance >= 85
                ? 'bg-[#FEF3C7] text-[#B45309]'
                : 'bg-[#FEE2E2] text-[#B91C1C]'
            }`}
          >
            {formatPercent(kpis.cumplimientoToneladas)}
          </span>
        </div>
      </div>

      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
          Cobertura de Clientes
        </div>
        <div className="mt-1 text-xl font-semibold text-[#0F172A] tabular-nums">
          {isProductFiltered ? 'N/A' : formatPercent(kpis.cumplimientoCobertura)}
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
          <span>
            {isProductFiltered
              ? 'Nivel ruta / zona'
              : `${formatInteger(kpis.clientesReales)} / ${formatInteger(kpis.coberturaPlanificada)}`}
          </span>
        </div>
      </div>

      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
          Valorización / Tonelada
        </div>
        <div className="mt-1 text-xl font-semibold text-[#0F172A] tabular-nums">
          {formatGuaranies(avgPricePerTon, true)}
        </div>
        <div className="mt-1.5 text-[11px] text-[#64748B]">Precio medio efectivo</div>
      </div>

      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
          Densidad por Circuito
        </div>
        <div className="mt-1 text-xl font-semibold text-[#0F172A] tabular-nums">
          {formatGuaranies(avgSalesPerRoute, true)}
        </div>
        <div className="mt-1.5 text-[11px] text-[#64748B] tabular-nums">
          {formatInteger(kpis.totalRutas)} rutas · {formatInteger(kpis.totalSupervisores)} supervisores
        </div>
      </div>
    </div>
  );
};

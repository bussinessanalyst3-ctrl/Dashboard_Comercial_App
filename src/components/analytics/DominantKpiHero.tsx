import React from 'react';
import { CommercialKPIs, HistoricalPoint } from '../../types/commercial';
import {
  formatGuaranies,
  formatTons,
  formatPercent,
  formatSignedPercent,
  formatInteger
} from '../../services/dataNormalizer';
import { getComplianceStatus } from '../../styles/theme';

interface DominantKpiHeroProps {
  kpis: CommercialKPIs;
  periodo: string;
  isProductFiltered?: boolean;
  selectedMetric?: 'facturacion' | 'toneladas';
  onSelectMetric?: (metric: 'facturacion' | 'toneladas') => void;
  previousPoint?: HistoricalPoint;
  yoyPoint?: HistoricalPoint;
}

export const DominantKpiHero: React.FC<DominantKpiHeroProps> = ({
  kpis,
  isProductFiltered = false,
  selectedMetric = 'facturacion',
  onSelectMetric,
  previousPoint,
  yoyPoint
}) => {
  const [internalMetric, setInternalMetric] = React.useState<'facturacion' | 'toneladas'>(selectedMetric);
  const metric = onSelectMetric ? selectedMetric : internalMetric;
  const setMetric = onSelectMetric || setInternalMetric;

  const isFact = metric === 'facturacion';

  const realValue = isFact ? kpis.ventasFacturacion : kpis.ventasToneladas;
  const objValue = isFact ? kpis.objetivoFacturacion : kpis.objetivoToneladas;
  const compliance = isFact ? kpis.cumplimientoFacturacion : kpis.cumplimientoToneladas;
  const delta = isFact ? kpis.diferenciaFacturacion : kpis.diferenciaToneladas;
  const complianceGap = compliance !== null ? compliance - 100 : null;

  const status = getComplianceStatus(compliance);

  // MoM comparison
  const prevVal = previousPoint
    ? isFact
      ? previousPoint.realFact
      : previousPoint.realTon
    : null;
  const momDelta = prevVal && prevVal > 0 ? ((realValue - prevVal) / prevVal) * 100 : null;

  // YoY comparison
  const yoyVal = yoyPoint ? (isFact ? yoyPoint.realFact : yoyPoint.realTon) : null;
  const yoyDelta = yoyVal && yoyVal > 0 ? ((realValue - yoyVal) / yoyVal) * 100 : null;

  // Derived efficiency metrics
  const avgPricePerTon =
    kpis.ventasToneladas > 0 ? Math.round(kpis.ventasFacturacion / kpis.ventasToneladas) : 0;
  const avgSalesPerRoute =
    kpis.totalRutas > 0 ? Math.round(kpis.ventasFacturacion / kpis.totalRutas) : 0;

  // Compact compliance track (0% to 125% scale -> 100% target marker at 80%)
  const bulletPct = compliance !== null ? Math.min(Math.max(compliance, 0), 125) : 0;
  const barColorClass =
    compliance === null
      ? 'bg-[#64748B]'
      : compliance >= 100
      ? 'bg-[#10B981]'
      : compliance >= 90
      ? 'bg-[#3B82F6]'
      : compliance >= 80
      ? 'bg-[#F59E0B]'
      : 'bg-[#EF4444]';

  const statusTextColor =
    compliance === null
      ? 'text-[#64748B]'
      : compliance >= 100
      ? 'text-[#10B981]'
      : compliance >= 90
      ? 'text-[#3B82F6]'
      : compliance >= 80
      ? 'text-[#F59E0B]'
      : 'text-[#EF4444]';

  const covPct = kpis.cumplimientoCobertura ?? 0;
  const covBarColor =
    covPct >= 90 ? 'bg-[#10B981]' : covPct >= 80 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]';
  const covTextColor =
    isProductFiltered
      ? 'text-[#64748B]'
      : covPct >= 90
      ? 'text-[#10B981]'
      : covPct >= 80
      ? 'text-[#F59E0B]'
      : 'text-[#EF4444]';

  return (
    <section
      aria-label="Indicadores clave de rendimiento"
      className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6"
    >
      {/* 1. PRIMARY KPI (2 cols): Cumplimiento vs. Meta + Metric Toggle + Thin Progress Bar */}
      <div className="md:col-span-2 xl:col-span-2 flex flex-col justify-between rounded-[8px] border border-[#1E293B] bg-[#111622] px-4 py-3">
        {/* Top Row: Label + Segmented Metric Switch */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#94A3B8]">
            Cumplimiento vs. Meta
          </span>

          <div
            role="group"
            aria-label="Cambiar métrica principal"
            className="inline-flex items-center rounded-[6px] border border-[#1E293B] bg-[#0B0F17] p-0.5 text-[11px]"
          >
            <button
              type="button"
              onClick={() => setMetric('facturacion')}
              className={`rounded-[4px] px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                isFact
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              Facturación (PYG)
            </button>
            <button
              type="button"
              onClick={() => setMetric('toneladas')}
              className={`rounded-[4px] px-2 py-0.5 font-medium transition-colors cursor-pointer ${
                !isFact
                  ? 'bg-[#3B82F6] text-white'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9]'
              }`}
            >
              Volumen (Ton)
            </button>
          </div>
        </div>

        {/* Middle Row: Primary Figure + Gap + MoM/YoY */}
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-[28px] leading-none font-semibold tracking-tight text-[#F1F5F9] tabular-nums">
              {formatPercent(compliance)}
            </span>
            {complianceGap !== null && (
              <span className={`text-xs font-medium tabular-nums ${statusTextColor}`}>
                {formatSignedPercent(complianceGap, 1)}
              </span>
            )}
            <span className="hidden sm:inline text-[11px] text-[#64748B]">
              · {status.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-[11px] tabular-nums shrink-0">
            {momDelta !== null && (
              <span className="text-[#94A3B8]" title={`Variación MoM vs. ${previousPoint?.periodo || 'mes anterior'}`}>
                MoM{' '}
                <span className={momDelta >= 0 ? 'font-medium text-[#10B981]' : 'font-medium text-[#EF4444]'}>
                  {formatSignedPercent(momDelta, 1)}
                </span>
              </span>
            )}
            {yoyDelta !== null && (
              <span className="text-[#94A3B8]" title={`Variación YoY vs. ${yoyPoint?.periodo || 'año anterior'}`}>
                YoY{' '}
                <span className={yoyDelta >= 0 ? 'font-medium text-[#10B981]' : 'font-medium text-[#EF4444]'}>
                  {formatSignedPercent(yoyDelta, 1)}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Bottom Row: Thin 6px Compliance Bar with 100% Marker (No 4-color legend) */}
        <div className="mt-2.5">
          <div className="relative h-1.5 w-full rounded-full bg-[#182030]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColorClass}`}
              style={{ width: `${(bulletPct / 125) * 100}%` }}
            />
            {/* 100% Target Tick */}
            <div
              className="absolute -top-[3px] h-3 w-[2px] rounded-full bg-[#F1F5F9]"
              style={{ left: '80%' }}
              title="Meta 100%"
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#64748B] tabular-nums">
            <span
              className="truncate"
              title={isFact ? formatGuaranies(realValue) : formatTons(realValue, 2)}
            >
              Real:{' '}
              <span className="text-[#94A3B8] font-medium">
                {isFact ? formatGuaranies(realValue, true) : formatTons(realValue, 2)}
              </span>
            </span>
            <span
              className="truncate"
              title={isFact ? formatGuaranies(objValue) : formatTons(objValue, 2)}
            >
              Meta:{' '}
              <span className="text-[#94A3B8] font-medium">
                {isFact ? formatGuaranies(objValue, true) : formatTons(objValue, 2)}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* 2. SECONDARY KPI 1: Ventas Reales */}
      <div className="flex flex-col justify-between rounded-[8px] border border-[#1E293B] bg-[#111622] px-3.5 py-3 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#94A3B8] truncate">
            Ventas Reales
          </span>
          <span className="text-[10px] font-medium text-[#64748B]">
            {isFact ? 'PYG' : 'Ton'}
          </span>
        </div>

        <div
          className="mt-1.5 truncate text-xl font-semibold tracking-tight text-[#F1F5F9] tabular-nums"
          title={isFact ? formatGuaranies(kpis.ventasFacturacion) : formatTons(kpis.ventasToneladas, 2)}
        >
          {isFact ? formatGuaranies(kpis.ventasFacturacion, true) : formatTons(kpis.ventasToneladas, 2)}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#1E293B]/80 pt-1.5 text-[11px] tabular-nums">
          <span
            className="truncate text-[#94A3B8]"
            title={isFact ? formatTons(kpis.ventasToneladas, 2) : formatGuaranies(kpis.ventasFacturacion)}
          >
            {isFact ? formatTons(kpis.ventasToneladas, 2) : formatGuaranies(kpis.ventasFacturacion, true)}
          </span>
          <span className="shrink-0 text-[#64748B]">
            {isFact ? formatPercent(kpis.cumplimientoToneladas) : formatPercent(kpis.cumplimientoFacturacion)}
          </span>
        </div>
      </div>

      {/* 3. SECONDARY KPI 2: Brecha vs. Meta */}
      <div className="flex flex-col justify-between rounded-[8px] border border-[#1E293B] bg-[#111622] px-3.5 py-3 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#94A3B8] truncate">
            Brecha vs. Meta
          </span>
          <span
            className={`text-[10px] font-medium ${
              delta >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
            }`}
          >
            {delta >= 0 ? 'Superávit' : 'Déficit'}
          </span>
        </div>

        <div
          className={`mt-1.5 truncate text-xl font-semibold tracking-tight tabular-nums ${
            delta >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'
          }`}
          title={`${delta > 0 ? '+' : ''}${isFact ? formatGuaranies(delta) : formatTons(delta, 2)}`}
        >
          {delta > 0 ? '+' : ''}
          {isFact ? formatGuaranies(delta, true) : formatTons(delta, 2)}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#1E293B]/80 pt-1.5 text-[11px] tabular-nums">
          <span className="truncate text-[#94A3B8]">
            {isFact
              ? `${kpis.diferenciaToneladas > 0 ? '+' : ''}${formatTons(kpis.diferenciaToneladas, 2)}`
              : `${kpis.diferenciaFacturacion > 0 ? '+' : ''}${formatGuaranies(kpis.diferenciaFacturacion, true)}`}
          </span>
          <span className="shrink-0 text-[#64748B]">
            {isFact ? 'Vol.' : 'Fact.'}
          </span>
        </div>
      </div>

      {/* 4. SECONDARY KPI 3: Cobertura de Clientes */}
      <div className="flex flex-col justify-between rounded-[8px] border border-[#1E293B] bg-[#111622] px-3.5 py-3 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#94A3B8] truncate">
            Cobertura
          </span>
          {!isProductFiltered && (
            <span className={`text-[11px] font-medium tabular-nums ${covTextColor}`}>
              {kpis.diferenciaCobertura > 0 ? '+' : ''}
              {formatInteger(kpis.diferenciaCobertura)} cli
            </span>
          )}
        </div>

        <div className="mt-1.5 flex items-baseline justify-between gap-1">
          <span className="truncate text-xl font-semibold tracking-tight text-[#F1F5F9] tabular-nums">
            {isProductFiltered ? 'N/A' : formatPercent(kpis.cumplimientoCobertura)}
          </span>
          {!isProductFiltered && (
            <span className="shrink-0 text-[11px] text-[#94A3B8] tabular-nums">
              {formatInteger(kpis.clientesReales)} / {formatInteger(kpis.coberturaPlanificada)}
            </span>
          )}
        </div>

        <div className="mt-2 pt-1.5 border-t border-[#1E293B]/80">
          {isProductFiltered ? (
            <span className="block truncate text-[11px] text-[#64748B]">
              Medida a nivel de ruta / zona
            </span>
          ) : (
            <div className="h-1 w-full rounded-full bg-[#182030] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${covBarColor}`}
                style={{ width: `${Math.min(Math.max(covPct, 0), 100)}%` }}
              />
            </div>
          )}
        </div>
      </div>

      {/* 5. SECONDARY KPI 4: Valorización / Tonelada & Densidad por Ruta */}
      <div className="flex flex-col justify-between rounded-[8px] border border-[#1E293B] bg-[#111622] px-3.5 py-3 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#94A3B8] truncate">
            Valor / Tonelada
          </span>
          <span className="text-[10px] font-medium text-[#64748B]">PYG</span>
        </div>

        <div
          className="mt-1.5 truncate text-xl font-semibold tracking-tight text-[#F1F5F9] tabular-nums"
          title={formatGuaranies(avgPricePerTon)}
        >
          {formatGuaranies(avgPricePerTon, true)}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#1E293B]/80 pt-1.5 text-[11px] tabular-nums">
          <span className="truncate text-[#94A3B8]" title={`Promedio por ruta: ${formatGuaranies(avgSalesPerRoute)}`}>
            Ruta: {formatGuaranies(avgSalesPerRoute, true)}
          </span>
          <span className="shrink-0 text-[#64748B]">
            {formatInteger(kpis.totalRutas)} rutas
          </span>
        </div>
      </div>
    </section>
  );
};

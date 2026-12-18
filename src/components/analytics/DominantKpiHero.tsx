import React from 'react';
import { CommercialKPIs, HistoricalPoint } from '../../types/commercial';
import {
  formatGuaranies,
  formatTons,
  formatPercent,
  formatSignedPercent,
  formatInteger
} from '../../services/dataNormalizer';

interface DominantKpiHeroProps {
  kpis: CommercialKPIs;
  periodo: string;
  isProductFiltered?: boolean;
  selectedMetric?: 'facturacion' | 'toneladas';
  onSelectMetric?: (metric: 'facturacion' | 'toneladas') => void;
  previousPoint?: HistoricalPoint;
  yoyPoint?: HistoricalPoint;
}

function getPillClasses(pct: number | null): string {
  if (pct === null || isNaN(pct)) {
    return 'bg-[#F1F5F9] text-[#334155]';
  }
  if (pct >= 100) {
    return 'bg-[#DCFCE7] text-[#15803D]';
  }
  if (pct >= 85) {
    return 'bg-[#FEF3C7] text-[#B45309]';
  }
  return 'bg-[#FEE2E2] text-[#B91C1C]';
}

function getBarColorClass(pct: number | null): string {
  if (pct === null || isNaN(pct)) {
    return 'bg-[#2563EB]';
  }
  if (pct >= 100) {
    return 'bg-[#16A34A]';
  }
  if (pct >= 85) {
    return 'bg-[#D97706]';
  }
  return 'bg-[#DC2626]';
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

  // MoM comparison for active primary metric
  const prevVal = previousPoint
    ? isFact
      ? previousPoint.realFact
      : previousPoint.realTon
    : null;
  const momDelta = prevVal && prevVal > 0 ? ((realValue - prevVal) / prevVal) * 100 : null;

  // YoY comparison for active primary metric
  const yoyVal = yoyPoint ? (isFact ? yoyPoint.realFact : yoyPoint.realTon) : null;
  const yoyDelta = yoyVal && yoyVal > 0 ? ((realValue - yoyVal) / yoyVal) * 100 : null;

  // Secondary metric MoM comparisons
  const prevTonVal = previousPoint && previousPoint.realTon > 0 ? previousPoint.realTon : null;
  const tonMomDelta = prevTonVal ? ((kpis.ventasToneladas - prevTonVal) / prevTonVal) * 100 : null;

  const avgPricePerTon =
    kpis.ventasToneladas > 0 ? Math.round(kpis.ventasFacturacion / kpis.ventasToneladas) : 0;
  const prevPricePerTon =
    previousPoint && previousPoint.realTon > 0
      ? Math.round(previousPoint.realFact / previousPoint.realTon)
      : null;
  const priceMomDelta =
    prevPricePerTon && prevPricePerTon > 0
      ? ((avgPricePerTon - prevPricePerTon) / prevPricePerTon) * 100
      : null;
  const targetPricePerTon =
    kpis.objetivoToneladas > 0 ? Math.round(kpis.objetivoFacturacion / kpis.objetivoToneladas) : 0;

  const avgSalesPerRoute =
    kpis.totalRutas > 0 ? Math.round(kpis.ventasFacturacion / kpis.totalRutas) : 0;
  const avgTonsPerRoute =
    kpis.totalRutas > 0 ? kpis.ventasToneladas / kpis.totalRutas : 0;

  // Compliance track scale: 0% to 125% -> 100% target marker at 80%
  const bulletPct = compliance !== null ? Math.min(Math.max(compliance, 0), 125) : 0;

  const covPct = kpis.cumplimientoCobertura ?? 0;

  return (
    <section
      aria-label="Indicadores clave de rendimiento"
      className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6"
    >
      {/* 1. PRIMARY KPI (2 cols): Facturación Consolidada / Volumen Consolidado */}
      <div className="md:col-span-2 xl:col-span-2 flex flex-col justify-between rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {/* Top Row: Label + Segmented Metric Switch on neutral #E2E8F0 track */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B] truncate">
            {isFact ? 'Facturación Consolidada' : 'Volumen Consolidado'}
          </span>

          <div
            role="group"
            aria-label="Cambiar métrica principal"
            className="inline-flex shrink-0 items-center rounded-[6px] bg-[#E2E8F0] p-0.5 text-[11px]"
          >
            <button
              type="button"
              onClick={() => setMetric('facturacion')}
              className={`rounded-[4px] px-2 py-0.5 font-medium transition-all cursor-pointer ${
                isFact
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Facturación (PYG)
            </button>
            <button
              type="button"
              onClick={() => setMetric('toneladas')}
              className={`rounded-[4px] px-2 py-0.5 font-medium transition-all cursor-pointer ${
                !isFact
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Volumen (Ton)
            </button>
          </div>
        </div>

        {/* Middle Row: 26-28px Primary Figure + Compliance Pill + MoM/YoY */}
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="truncate text-[26px] xl:text-[28px] leading-none font-semibold tracking-tight text-[#0F172A] tabular-nums"
              title={isFact ? formatGuaranies(realValue) : formatTons(realValue, 2)}
            >
              {isFact ? formatGuaranies(realValue, true) : formatTons(realValue, 2)}
            </span>

            <span
              className={`inline-flex shrink-0 items-center rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${getPillClasses(
                compliance
              )}`}
              title="Porcentaje de cumplimiento vs. meta"
            >
              {formatPercent(compliance)}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-[11px] tabular-nums shrink-0">
            {momDelta !== null && (
              <span
                className="text-[#64748B]"
                title={`Variación MoM vs. ${previousPoint?.periodo || 'mes anterior'}`}
              >
                MoM{' '}
                <span
                  className={`font-semibold ${
                    momDelta >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {momDelta >= 0 ? '▲' : '▼'} {formatSignedPercent(momDelta, 1)}
                </span>
              </span>
            )}
            {yoyDelta !== null && (
              <span
                className="text-[#64748B]"
                title={`Variación YoY vs. ${yoyPoint?.periodo || 'año anterior'}`}
              >
                YoY{' '}
                <span
                  className={`font-semibold ${
                    yoyDelta >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                  }`}
                >
                  {yoyDelta >= 0 ? '▲' : '▼'} {formatSignedPercent(yoyDelta, 1)}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Bottom Row: Thin 7px Compliance Bar with 100% Target Marker + Meta & Brecha */}
        <div className="mt-2.5">
          <div className="relative h-[7px] w-full rounded-full bg-[#E2E8F0]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${getBarColorClass(compliance)}`}
              style={{ width: `${(bulletPct / 125) * 100}%` }}
            />
            {/* 100% Target Reference Tick */}
            <div
              className="absolute -top-[3px] h-[13px] w-[2px] rounded-full bg-[#0F172A]"
              style={{ left: '80%' }}
              title="Meta 100%"
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] tabular-nums">
            <span
              className="truncate text-[#64748B]"
              title={isFact ? formatGuaranies(objValue) : formatTons(objValue, 2)}
            >
              Meta:{' '}
              <span className="font-medium text-[#334155]">
                {isFact ? formatGuaranies(objValue, true) : formatTons(objValue, 2)}
              </span>
            </span>

            <span
              className={`truncate font-semibold ${
                delta >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
              title={`Brecha exacta: ${delta > 0 ? '+' : ''}${
                isFact ? formatGuaranies(delta) : formatTons(delta, 2)
              }`}
            >
              {delta >= 0 ? '▲' : '▼'} {delta > 0 ? '+' : ''}
              {isFact ? formatGuaranies(delta, true) : formatTons(delta, 2)}
            </span>
          </div>
        </div>
      </div>

      {/* 2. SECONDARY KPI 1: Despacho Físico */}
      <div className="flex flex-col justify-between rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B] truncate">
            Despacho Físico
          </span>
          <span
            className={`inline-flex shrink-0 items-center rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${getPillClasses(
              kpis.cumplimientoToneladas
            )}`}
            title="Cumplimiento de meta física"
          >
            {formatPercent(kpis.cumplimientoToneladas)}
          </span>
        </div>

        <div
          className="mt-2 truncate text-[21px] leading-tight font-semibold tracking-tight text-[#0F172A] tabular-nums"
          title={formatTons(kpis.ventasToneladas, 2)}
        >
          {formatTons(kpis.ventasToneladas, 2)}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-1.5 text-[11px] tabular-nums">
          <span
            className="truncate text-[#64748B]"
            title={`Meta física: ${formatTons(kpis.objetivoToneladas, 2)}`}
          >
            Meta: <span className="font-medium text-[#334155]">{formatTons(kpis.objetivoToneladas, 1)}</span>
          </span>

          {tonMomDelta !== null ? (
            <span
              className={`shrink-0 font-semibold ${
                tonMomDelta >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
              title={`Variación MoM de volumen vs. ${previousPoint?.periodo || 'mes anterior'}`}
            >
              {tonMomDelta >= 0 ? '▲' : '▼'} {formatSignedPercent(tonMomDelta, 1)}
            </span>
          ) : (
            <span
              className={`shrink-0 font-semibold ${
                kpis.diferenciaToneladas >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
            >
              {kpis.diferenciaToneladas >= 0 ? '▲' : '▼'}{' '}
              {kpis.diferenciaToneladas > 0 ? '+' : ''}
              {formatTons(kpis.diferenciaToneladas, 1)}
            </span>
          )}
        </div>
      </div>

      {/* 3. SECONDARY KPI 2: Cobertura de Clientes */}
      <div className="flex flex-col justify-between rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B] truncate">
            Cobertura de Clientes
          </span>
          {!isProductFiltered && (
            <span
              className={`inline-flex shrink-0 items-center rounded-[4px] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${getPillClasses(
                kpis.cumplimientoCobertura
              )}`}
            >
              {formatPercent(kpis.cumplimientoCobertura)}
            </span>
          )}
        </div>

        <div className="mt-2 flex items-baseline justify-between gap-1.5">
          <span className="truncate text-[21px] leading-tight font-semibold tracking-tight text-[#0F172A] tabular-nums">
            {isProductFiltered ? 'N/A' : formatInteger(kpis.clientesReales)}
          </span>
          {!isProductFiltered && (
            <span className="shrink-0 text-[11px] text-[#64748B] tabular-nums">
              / {formatInteger(kpis.coberturaPlanificada)} plan
            </span>
          )}
        </div>

        <div className="mt-2 border-t border-[#F1F5F9] pt-1.5">
          {isProductFiltered ? (
            <span className="block truncate text-[11px] text-[#64748B]">
              Medida a nivel de ruta / zona
            </span>
          ) : (
            <div className="flex items-center gap-2">
              <div className="h-[5px] flex-1 rounded-full bg-[#E2E8F0] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${getBarColorClass(
                    kpis.cumplimientoCobertura
                  )}`}
                  style={{ width: `${Math.min(Math.max(covPct, 0), 100)}%` }}
                />
              </div>
              <span
                className={`shrink-0 text-[11px] font-semibold tabular-nums ${
                  kpis.diferenciaCobertura >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                }`}
              >
                {kpis.diferenciaCobertura >= 0 ? '▲' : '▼'}{' '}
                {kpis.diferenciaCobertura > 0 ? '+' : ''}
                {formatInteger(kpis.diferenciaCobertura)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* 4. SECONDARY KPI 3: Valorización / Tonelada */}
      <div className="flex flex-col justify-between rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B] truncate">
            Valorización / Ton
          </span>
          <span className="shrink-0 rounded-[4px] bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]">
            PYG
          </span>
        </div>

        <div
          className="mt-2 truncate text-[21px] leading-tight font-semibold tracking-tight text-[#0F172A] tabular-nums"
          title={`Precio medio efectivo: ${formatGuaranies(avgPricePerTon)} / Ton`}
        >
          {formatGuaranies(avgPricePerTon, true)}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-1.5 text-[11px] tabular-nums">
          <span
            className="truncate text-[#64748B]"
            title={`Valorización meta: ${formatGuaranies(targetPricePerTon)} / Ton`}
          >
            Meta: <span className="font-medium text-[#334155]">{formatGuaranies(targetPricePerTon, true)}</span>
          </span>
          {priceMomDelta !== null ? (
            <span
              className={`shrink-0 font-semibold ${
                priceMomDelta >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
              title={`Variación MoM vs. ${previousPoint?.periodo || 'mes anterior'}`}
            >
              {priceMomDelta >= 0 ? '▲' : '▼'} {formatSignedPercent(priceMomDelta, 1)}
            </span>
          ) : (
            <span className="shrink-0 text-[#64748B]">Mix real</span>
          )}
        </div>
      </div>

      {/* 5. SECONDARY KPI 4: Densidad por Circuito */}
      <div className="flex flex-col justify-between rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B] truncate">
            Densidad / Circuito
          </span>
          <span className="shrink-0 rounded-[4px] bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569] tabular-nums">
            {formatInteger(kpis.totalRutas)} rutas
          </span>
        </div>

        <div
          className="mt-2 truncate text-[21px] leading-tight font-semibold tracking-tight text-[#0F172A] tabular-nums"
          title={`Facturación promedio por circuito: ${formatGuaranies(avgSalesPerRoute)}`}
        >
          {formatGuaranies(avgSalesPerRoute, true)}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-1.5 text-[11px] tabular-nums">
          <span
            className="truncate text-[#64748B]"
            title={`Volumen promedio por ruta: ${formatTons(avgTonsPerRoute, 2)}`}
          >
            {formatTons(avgTonsPerRoute, 1)} / ruta
          </span>
          <span className="shrink-0 text-[#64748B]">
            {formatInteger(kpis.totalSupervisores)} sup.
          </span>
        </div>
      </div>
    </section>
  );
};

import React, { useState } from 'react';
import { HistoricalPoint } from '../types/commercial';
import {
  formatGuaranies,
  formatTons,
  formatPercent,
  formatSignedPercent,
  formatPeriodDisplay,
  formatInteger
} from '../services/dataNormalizer';
import {
  CHART_TOOLTIP_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_GRID_STROKE,
  AnalyticsEmptyState
} from './analytics/AnalyticsEmptyState';
import { AlertCircle, ArrowRight } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

interface HistoricalComparisonProps {
  timeline: HistoricalPoint[];
  currentPeriod: string;
  onSelectPeriod: (p: string) => void;
}

export const HistoricalComparison: React.FC<HistoricalComparisonProps> = ({
  timeline,
  currentPeriod,
  onSelectPeriod
}) => {
  const [chartMetric, setChartMetric] = useState<'facturacion' | 'toneladas'>('facturacion');
  const [basePeriod, setBasePeriod] = useState<string>(
    currentPeriod && currentPeriod !== 'TODOS'
      ? currentPeriod
      : timeline[timeline.length - 1]?.periodo || 'sept-26'
  );

  const [comparePeriod, setComparePeriod] = useState<string>(() => {
    const idx = timeline.findIndex(t => t.periodo === basePeriod);
    if (idx > 0) return timeline[idx - 1].periodo;
    return timeline[0]?.periodo || '';
  });

  const basePoint = timeline.find(t => t.periodo === basePeriod);
  const comparePoint = timeline.find(t => t.periodo === comparePeriod);

  // YoY candidate
  const [baseMonth, baseYear] = (basePeriod || '').split('-');
  const yoyTargetPeriod = `${baseMonth}-${(parseInt(baseYear || '26', 10) - 1).toString().padStart(2, '0')}`;
  const yoyPoint = timeline.find(t => t.periodo === yoyTargetPeriod);

  const calcDelta = (curVal: number, prevVal: number) => {
    const diff = curVal - prevVal;
    const pct = prevVal > 0 ? (diff / prevVal) * 100 : null;
    return { diff, pct };
  };

  const factMoM = basePoint && comparePoint ? calcDelta(basePoint.realFact, comparePoint.realFact) : null;
  const tonMoM = basePoint && comparePoint ? calcDelta(basePoint.realTon, comparePoint.realTon) : null;
  const cobMoM = basePoint && comparePoint ? calcDelta(basePoint.clientesReal, comparePoint.clientesReal) : null;

  const factYoY = basePoint && yoyPoint ? calcDelta(basePoint.realFact, yoyPoint.realFact) : null;
  const tonYoY = basePoint && yoyPoint ? calcDelta(basePoint.realTon, yoyPoint.realTon) : null;

  // Totals for chronological table
  const totalRealFact = timeline.reduce((acc, t) => acc + t.realFact, 0);
  const totalObjFact = timeline.reduce((acc, t) => acc + t.objetivoFact, 0);
  const totalRealTon = timeline.reduce((acc, t) => acc + t.realTon, 0);
  const totalObjTon = timeline.reduce((acc, t) => acc + t.objetivoTon, 0);
  const totalCumplFact = totalObjFact > 0 ? (totalRealFact / totalObjFact) * 100 : null;
  const totalCumplTon = totalObjTon > 0 ? (totalRealTon / totalObjTon) * 100 : null;

  const seriesColor = chartMetric === 'facturacion' ? '#1D4ED8' : '#0D9488';

  return (
    <div className="space-y-3.5">
      {/* Compact Period Comparison Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-[#64748B]">Base:</span>
            <select
              value={basePeriod}
              onChange={e => setBasePeriod(e.target.value)}
              className="h-7 rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] px-2 text-xs font-medium text-[#0F172A] hover:border-[#CBD5E1] focus:border-[#1D4ED8] focus:outline-hidden cursor-pointer"
            >
              {timeline.map(t => (
                <option key={t.periodo} value={t.periodo}>
                  {formatPeriodDisplay(t.periodo)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-[#64748B]">Comparar vs.:</span>
            <select
              value={comparePeriod}
              onChange={e => setComparePeriod(e.target.value)}
              className="h-7 rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] px-2 text-xs font-medium text-[#0F172A] hover:border-[#CBD5E1] focus:border-[#1D4ED8] focus:outline-hidden cursor-pointer"
            >
              {timeline.map(t => (
                <option key={t.periodo} value={t.periodo}>
                  {formatPeriodDisplay(t.periodo)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Inline Completeness Indicators */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#475569]">
          <span className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${basePoint?.hasVentas ? 'bg-[#16A34A]' : 'bg-[#DC2626]'}`} />
            Ventas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${basePoint?.hasObjetivos ? 'bg-[#16A34A]' : 'bg-[#DC2626]'}`} />
            Objetivos
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${basePoint?.hasCobertura ? 'bg-[#16A34A]' : 'bg-[#DC2626]'}`} />
            Cobertura
          </span>
        </div>
      </div>

      {/* HISTORICAL LINE / SUBTLE AREA CHART */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5 mb-3">
          <div>
            <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
              Serie Histórica · Real vs. Meta
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Evolución consolidada con referencia punteada de objetivo
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-3 text-[11px] font-medium text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3.5 rounded-full" style={{ backgroundColor: seriesColor }} /> Real
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3.5 border-b-[1.5px] border-dashed border-[#94A3B8]" /> Meta
              </span>
            </div>

            <div className="inline-flex items-center rounded-[6px] bg-[#E2E8F0] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setChartMetric('facturacion')}
                className={`rounded-[4px] px-2 py-0.5 font-medium transition-all cursor-pointer ${
                  chartMetric === 'facturacion'
                    ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Facturación (PYG)
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('toneladas')}
                className={`rounded-[4px] px-2 py-0.5 font-medium transition-all cursor-pointer ${
                  chartMetric === 'toneladas'
                    ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Volumen (Ton)
              </button>
            </div>
          </div>
        </div>

        {timeline.length === 0 ? (
          <AnalyticsEmptyState compact message="Sin datos históricos registrados." />
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={timeline.map(t => ({
                  name: formatPeriodDisplay(t.periodo),
                  Real: chartMetric === 'facturacion' ? Math.round(t.realFact / 1_000_000) : t.realTon,
                  Meta: chartMetric === 'facturacion' ? Math.round(t.objetivoFact / 1_000_000) : t.objetivoTon
                }))}
                margin={{ top: 8, right: 12, left: -6, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="histAreaFillLight" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={seriesColor} stopOpacity={0.06} />
                    <stop offset="95%" stopColor={seriesColor} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={CHART_GRID_STROKE} vertical={false} />
                <XAxis
                  dataKey="name"
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={v =>
                    chartMetric === 'facturacion'
                      ? `₲${Number(v).toLocaleString('es-PY')}M`
                      : `${Number(v).toLocaleString('es-PY')}T`
                  }
                />
                <Tooltip
                  formatter={(val: any, name: any) => [
                    chartMetric === 'facturacion'
                      ? formatGuaranies(Number(val) * 1_000_000)
                      : formatTons(Number(val), 2),
                    name === 'Real' ? 'Venta Real' : 'Meta del Período'
                  ]}
                  contentStyle={CHART_TOOLTIP_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                />
                <Area
                  type="monotone"
                  dataKey="Meta"
                  stroke="#94A3B8"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  fill="none"
                />
                <Area
                  type="monotone"
                  dataKey="Real"
                  stroke={seriesColor}
                  strokeWidth={2}
                  fill="url(#histAreaFillLight)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* FLAT COMPARATIVE PANELS (MoM & YoY) */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {/* MoM Panel */}
        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5 mb-3">
            <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
              Variación MoM · {formatPeriodDisplay(basePeriod)} vs. {formatPeriodDisplay(comparePeriod)}
            </h3>
          </div>

          {!basePoint || !comparePoint ? (
            <div className="py-6 text-center text-xs text-[#64748B]">
              Datos insuficientes para comparar períodos.
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9] text-xs">
              <div className="flex items-center justify-between py-2.5">
                <div>
                  <div className="font-medium text-[#0F172A]">Facturación Real</div>
                  <div className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                    {formatGuaranies(basePoint.realFact, true)} vs. {formatGuaranies(comparePoint.realFact, true)}
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className={`font-semibold ${(factMoM?.pct ?? 0) >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                    {typeof factMoM?.pct === 'number'
                      ? `${factMoM.pct >= 0 ? '▲' : '▼'} ${formatSignedPercent(factMoM.pct, 1)}`
                      : 'N/D'}
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {(factMoM?.diff ?? 0) > 0 ? '+' : ''}
                    {formatGuaranies(factMoM?.diff, true)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <div>
                  <div className="font-medium text-[#0F172A]">Volumen Despachado</div>
                  <div className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                    {formatTons(basePoint.realTon, 2)} vs. {formatTons(comparePoint.realTon, 2)}
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className={`font-semibold ${(tonMoM?.pct ?? 0) >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                    {typeof tonMoM?.pct === 'number'
                      ? `${tonMoM.pct >= 0 ? '▲' : '▼'} ${formatSignedPercent(tonMoM.pct, 1)}`
                      : 'N/D'}
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {(tonMoM?.diff ?? 0) > 0 ? '+' : ''}
                    {formatTons(tonMoM?.diff, 2)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <div>
                  <div className="font-medium text-[#0F172A]">Clientes Efectivos</div>
                  <div className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                    {formatInteger(basePoint.clientesReal)} vs. {formatInteger(comparePoint.clientesReal)} cli
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className={`font-semibold ${(cobMoM?.pct ?? 0) >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                    {typeof cobMoM?.pct === 'number'
                      ? `${cobMoM.pct >= 0 ? '▲' : '▼'} ${formatSignedPercent(cobMoM.pct, 1)}`
                      : 'N/D'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* YoY Panel */}
        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5 mb-3">
            <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
              Variación YoY · {basePeriod} vs. {yoyTargetPeriod}
            </h3>
          </div>

          {!yoyPoint ? (
            <div className="flex items-start gap-2.5 rounded-[6px] border border-[#FDE68A] bg-[#FEF3C7] p-3 text-xs text-[#B45309]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">Período interanual ({yoyTargetPeriod}) no cargado</div>
                <p className="mt-1 text-[11px] text-[#92400E] leading-relaxed">
                  Importa el archivo correspondiente a {yoyTargetPeriod} en Data Management para habilitar la comparación interanual directa.
                </p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9] text-xs">
              <div className="flex items-center justify-between py-2.5">
                <div>
                  <div className="font-medium text-[#0F172A]">Facturación Anual</div>
                  <div className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                    {formatGuaranies(basePoint?.realFact, true)} vs. {formatGuaranies(yoyPoint.realFact, true)}
                  </div>
                </div>
                <div className={`font-semibold tabular-nums ${(factYoY?.pct ?? 0) >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                  {typeof factYoY?.pct === 'number'
                    ? `${factYoY.pct >= 0 ? '▲' : '▼'} ${formatSignedPercent(factYoY.pct, 1)} YoY`
                    : 'N/D'}
                </div>
              </div>

              <div className="flex items-center justify-between py-2.5">
                <div>
                  <div className="font-medium text-[#0F172A]">Volumen Anual</div>
                  <div className="mt-0.5 text-[11px] text-[#64748B] tabular-nums">
                    {formatTons(basePoint?.realTon, 2)} vs. {formatTons(yoyPoint.realTon, 2)}
                  </div>
                </div>
                <div className={`font-semibold tabular-nums ${(tonYoY?.pct ?? 0) >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
                  {typeof tonYoY?.pct === 'number'
                    ? `${tonYoY.pct >= 0 ? '▲' : '▼'} ${formatSignedPercent(tonYoY.pct, 1)} YoY`
                    : 'N/D'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* HIGH-DENSITY CHRONOLOGICAL TABLE */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="border-b border-[#E2E8F0] px-4 py-3">
          <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
            Historial Cronológico de Períodos ({formatInteger(timeline.length)})
          </h3>
        </div>

        {timeline.length === 0 ? (
          <AnalyticsEmptyState message="No existen períodos registrados." />
        ) : (
          <div className="max-h-[400px] overflow-auto">
            <table className="w-full text-left text-[13px] border-collapse">
              <thead className="sticky top-0 z-20 bg-[#F8FAFC] shadow-[inset_0_-1px_0_#E2E8F0]">
                <tr className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                  <th className="sticky left-0 z-30 bg-[#F8FAFC] py-2.5 px-3.5 min-w-[160px]">Período</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Facturación Real</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Meta (PYG)</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap min-w-[135px]">% Fact.</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Volumen Real</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Meta Ton</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">% Ton</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Cobertura</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {timeline.map(t => {
                  const cFact = t.cumplimientoFact ?? 0;
                  const cTon = t.cumplimientoTon ?? 0;
                  const barColor =
                    t.cumplimientoFact === null
                      ? 'bg-[#2563EB]'
                      : cFact >= 100
                      ? 'bg-[#16A34A]'
                      : cFact >= 85
                      ? 'bg-[#D97706]'
                      : 'bg-[#DC2626]';
                  const pctColor =
                    t.cumplimientoFact === null
                      ? 'text-[#334155]'
                      : cFact >= 100
                      ? 'text-[#15803D]'
                      : cFact >= 85
                      ? 'text-[#B45309]'
                      : 'text-[#B91C1C]';

                  return (
                    <tr key={t.periodo} className="group h-9 hover:bg-[#F8FAFC] text-[#0F172A] transition-colors">
                      <td className="sticky left-0 z-10 bg-[#FFFFFF] group-hover:bg-[#F8FAFC] py-2 px-3.5 font-medium whitespace-nowrap transition-colors">
                        {formatPeriodDisplay(t.periodo)}
                      </td>
                      <td className="py-2 px-3 text-right font-medium tabular-nums whitespace-nowrap">
                        {formatGuaranies(t.realFact)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatGuaranies(t.objetivoFact)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <div className="h-[5px] w-14 rounded-full bg-[#E2E8F0] overflow-hidden shrink-0">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${Math.min(Math.max(cFact, 0), 100)}%` }}
                            />
                          </div>
                          <span className={`font-semibold w-12 text-right ${pctColor}`}>
                            {formatPercent(t.cumplimientoFact)}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        {formatTons(t.realTon, 2)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatTons(t.objetivoTon, 2)}
                      </td>
                      <td className="py-2 px-3 text-right font-semibold tabular-nums whitespace-nowrap">
                        <span
                          className={
                            t.cumplimientoTon === null
                              ? 'text-[#334155]'
                              : cTon >= 100
                              ? 'text-[#15803D]'
                              : cTon >= 85
                              ? 'text-[#B45309]'
                              : 'text-[#B91C1C]'
                          }
                        >
                          {formatPercent(t.cumplimientoTon)}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatInteger(t.clientesReal)} / {formatInteger(t.coberturaObj)} ({formatPercent(t.cumplimientoCob)})
                      </td>
                      <td className="py-2 px-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectPeriod(t.periodo)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                        >
                          <span>Filtrar</span>
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="sticky bottom-0 z-20 bg-[#F1F5F9] shadow-[inset_0_1.5px_0_#CBD5E1]">
                <tr className="h-10 text-xs font-semibold text-[#0F172A] tabular-nums">
                  <td className="sticky left-0 z-30 bg-[#F1F5F9] py-2 px-3.5 text-[11px] uppercase tracking-[0.05em] text-[#475569]">
                    Acumulado ({formatInteger(timeline.length)})
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">{formatGuaranies(totalRealFact)}</td>
                  <td className="py-2 px-3 text-right text-[#475569] whitespace-nowrap">{formatGuaranies(totalObjFact)}</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <span className={(totalCumplFact ?? 0) >= 100 ? 'text-[#15803D]' : (totalCumplFact ?? 0) >= 85 ? 'text-[#B45309]' : 'text-[#B91C1C]'}>
                      {formatPercent(totalCumplFact)}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">{formatTons(totalRealTon, 2)}</td>
                  <td className="py-2 px-3 text-right text-[#475569] whitespace-nowrap">{formatTons(totalObjTon, 2)}</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <span className={(totalCumplTon ?? 0) >= 100 ? 'text-[#15803D]' : (totalCumplTon ?? 0) >= 85 ? 'text-[#B45309]' : 'text-[#B91C1C]'}>
                      {formatPercent(totalCumplTon)}
                    </span>
                  </td>
                  <td className="py-2 px-3" />
                  <td className="py-2 px-3.5" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

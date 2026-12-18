import React, { useState } from 'react';
import {
  CommercialKPIs,
  DimensionAggregation,
  HistoricalPoint,
  FilterState
} from '../types/commercial';
import {
  formatGuaranies,
  formatTons,
  formatPercent,
  formatPeriodDisplay
} from '../services/dataNormalizer';
import { DominantKpiHero } from './analytics/DominantKpiHero';
import { ContextBanner } from './analytics/ContextBanner';
import { VarianceChart } from './analytics/VarianceChart';
import { ParetoChart } from './analytics/ParetoChart';
import { CommercialDiagnosisTable } from './analytics/CommercialDiagnosisTable';
import {
  CHART_TOOLTIP_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_GRID_STROKE
} from './analytics/AnalyticsEmptyState';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { Layers } from 'lucide-react';

interface ExecutiveDashboardProps {
  kpis: CommercialKPIs;
  filters: FilterState;
  zoneAggs: DimensionAggregation[];
  supervisorAggs: DimensionAggregation[];
  productAggs: DimensionAggregation[];
  routeAggs: DimensionAggregation[];
  timeline: HistoricalPoint[];
  totalVentasCount: number;
  supabaseConnected: boolean;
  onSelectPeriod: (p: string) => void;
  onSelectZone: (z: string) => void;
  onSelectProduct: (p: string) => void;
  onSelectRoute: (r: string) => void;
  onSelectSupervisor: (s: string) => void;
  onResetFilters?: () => void;
}

export const ExecutiveDashboard: React.FC<ExecutiveDashboardProps> = ({
  kpis,
  filters,
  zoneAggs,
  supervisorAggs,
  productAggs,
  routeAggs,
  timeline,
  totalVentasCount,
  supabaseConnected,
  onSelectZone,
  onSelectProduct,
  onSelectRoute,
  onSelectSupervisor,
  onResetFilters
}) => {
  const [selectedMetric, setSelectedMetric] = useState<'facturacion' | 'toneladas'>('facturacion');

  const isProductFiltered = filters.producto !== 'TODOS';
  const seriesColor = selectedMetric === 'facturacion' ? '#1D4ED8' : '#0D9488';

  // Find previous and YoY points for comparative momentum
  const currentIdx = timeline.findIndex(t => t.periodo === filters.periodo);
  const previousPoint = currentIdx > 0 ? timeline[currentIdx - 1] : undefined;

  const [mName, yNum] = (filters.periodo || '').split('-');
  const yoyPeriodKey = `${mName}-${(parseInt(yNum || '26', 10) - 1).toString().padStart(2, '0')}`;
  const yoyPoint = timeline.find(t => t.periodo === yoyPeriodKey);

  return (
    <div className="space-y-3.5">
      {/* Empty State Notice if Data Wiped */}
      {totalVentasCount === 0 && (
        <div className="rounded-[8px] border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-3 text-xs">
          <div className="flex items-center gap-2 font-semibold text-[#0F172A]">
            <Layers className="h-4 w-4 text-[#1D4ED8]" />
            Sin registros visibles para la selección actual
          </div>
          <p className="mt-1 text-[#475569] leading-relaxed">
            Ajusta los filtros activos o carga tu archivo comercial mensual desde <strong>Data Management</strong>.
          </p>
        </div>
      )}

      {/* 1-Line Minimalist Executive Diagnosis Strip */}
      <ContextBanner
        filters={filters}
        kpis={kpis}
        totalVentasRecords={totalVentasCount}
        supabaseConnected={supabaseConnected}
      />

      {/* Unified 1-Row High-Density KPI Strip (1 Primary [2 cols] + 4 Secondary [1 col each]) */}
      <DominantKpiHero
        kpis={kpis}
        periodo={filters.periodo}
        isProductFiltered={isProductFiltered}
        selectedMetric={selectedMetric}
        onSelectMetric={setSelectedMetric}
        previousPoint={previousPoint}
        yoyPoint={yoyPoint}
      />

      {/* PRIMARY ANALYTICAL GRID — VISIBLE ABOVE THE FOLD */}
      <div className="space-y-3.5">
        {/* ROW 1: EVOLUCIÓN MULTIMENSUAL + DESVIACIÓN NETA POR ZONA */}
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
          {/* Time-Series Chart (7 cols) */}
          <div className="lg:col-span-7 rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5 mb-3">
              <div>
                <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
                  Evolución Multimensual · Real vs. Meta
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Tendencia histórica de {selectedMetric === 'facturacion' ? 'facturación (PYG)' : 'volumen (Ton)'} por período
                </p>
              </div>

              <div className="flex items-center gap-3 text-[11px] font-medium text-[#475569]">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="h-0.5 w-3.5 rounded-full"
                    style={{ backgroundColor: seriesColor }}
                  />{' '}
                  Real
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-0.5 w-3.5 border-b-[1.5px] border-dashed border-[#94A3B8]" /> Meta
                </span>
              </div>
            </div>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={timeline.map(t => ({
                    periodo: t.periodo,
                    name: formatPeriodDisplay(t.periodo),
                    Objetivo: selectedMetric === 'facturacion' ? Math.round(t.objetivoFact / 1_000_000) : t.objetivoTon,
                    Real: selectedMetric === 'facturacion' ? Math.round(t.realFact / 1_000_000) : t.realTon,
                    cumplimiento: selectedMetric === 'facturacion' ? t.cumplimientoFact : t.cumplimientoTon
                  }))}
                  margin={{ top: 8, right: 12, left: -8, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="realGradientLight" x1="0" y1="0" x2="0" y2="1">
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
                      selectedMetric === 'facturacion'
                        ? `₲${Number(v).toLocaleString('es-PY')}M`
                        : `${Number(v).toLocaleString('es-PY')}T`
                    }
                  />
                  <Tooltip
                    formatter={(val: any, name: any) => [
                      selectedMetric === 'facturacion'
                        ? formatGuaranies(Number(val) * 1_000_000)
                        : formatTons(Number(val), 2),
                      name === 'Real' ? 'Venta Real' : 'Meta del Período'
                    ]}
                    contentStyle={CHART_TOOLTIP_STYLE}
                    labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  />
                  <Area
                    type="monotone"
                    dataKey="Objetivo"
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
                    fill="url(#realGradientLight)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Variance Chart by Zone (5 cols) */}
          <div className="lg:col-span-5">
            <VarianceChart
              data={zoneAggs}
              title="Desviación Neta por Zona"
              dimensionLabel="Zona Territorial"
              onSelectDimension={onSelectZone}
              onResetFilters={onResetFilters}
            />
          </div>
        </div>

        {/* ROW 2: CURVA DE PARETO DE PRODUCTOS (80/20) + SUPERVISIÓN COMERCIAL */}
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
          {/* Pareto Chart (7 cols) */}
          <div className="lg:col-span-7">
            <ParetoChart
              products={productAggs}
              onSelectProduct={onSelectProduct}
              onResetFilters={onResetFilters}
            />
          </div>

          {/* Supervisor Efficiency Summary (5 cols) */}
          <div className="lg:col-span-5 rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5 mb-2">
              <div>
                <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
                  Desempeño por Supervisión
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Cumplimiento de metas por equipo comercial
                </p>
              </div>
              <span className="rounded-[4px] bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-medium text-[#475569] tabular-nums">
                {supervisorAggs.length} supervisores
              </span>
            </div>

            <div className="divide-y divide-[#F1F5F9]">
              {supervisorAggs.map((sup, idx) => {
                const cFact = sup.cumplimientoFact ?? 0;
                const badgeClass =
                  sup.cumplimientoFact === null
                    ? 'bg-[#F1F5F9] text-[#334155]'
                    : cFact >= 100
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : cFact >= 85
                    ? 'bg-[#FEF3C7] text-[#B45309]'
                    : 'bg-[#FEE2E2] text-[#B91C1C]';
                const barClass =
                  sup.cumplimientoFact === null
                    ? 'bg-[#2563EB]'
                    : cFact >= 100
                    ? 'bg-[#16A34A]'
                    : cFact >= 85
                    ? 'bg-[#D97706]'
                    : 'bg-[#DC2626]';

                return (
                  <button
                    key={sup.clave}
                    type="button"
                    onClick={() => onSelectSupervisor(sup.clave)}
                    className="w-full py-2.5 px-1.5 text-left hover:bg-[#F8FAFC] rounded-[4px] cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-medium text-[#64748B] tabular-nums w-4">
                          {idx + 1}.
                        </span>
                        <span className="font-medium text-[#0F172A] truncate" title={sup.nombre}>
                          {sup.nombre}
                        </span>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${badgeClass}`}
                      >
                        {formatPercent(sup.cumplimientoFact)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#64748B] tabular-nums pl-6 mb-1.5">
                      <span>
                        Real: <span className="font-medium text-[#334155]">{formatGuaranies(sup.realFact, true)}</span>
                      </span>
                      <span>Meta: {formatGuaranies(sup.objetivoFact, true)}</span>
                      <span
                        className={`font-semibold ${
                          sup.deltaFact >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {sup.deltaFact >= 0 ? '▲' : '▼'} {sup.deltaFact > 0 ? '+' : ''}
                        {formatGuaranies(sup.deltaFact, true)}
                      </span>
                    </div>

                    <div className="pl-6">
                      <div className="h-[5px] w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                          style={{ width: `${Math.min(Math.max(cFact, 0), 100)}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ZONA E — DIAGNÓSTICO COMERCIAL AVANZADO */}
      <CommercialDiagnosisTable
        routeAggs={routeAggs}
        productAggs={productAggs}
        supervisorAggs={supervisorAggs}
        onSelectRoute={onSelectRoute}
        onSelectProduct={onSelectProduct}
        onSelectSupervisor={onSelectSupervisor}
        onResetFilters={onResetFilters}
      />
    </div>
  );
};

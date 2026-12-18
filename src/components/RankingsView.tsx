import React, { useState } from 'react';
import { DimensionAggregation } from '../types/commercial';
import {
  formatGuaranies,
  formatTons,
  formatPercent,
  formatInteger
} from '../services/dataNormalizer';
import { ParetoChart } from './analytics/ParetoChart';
import {
  CHART_TOOLTIP_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_GRID_STROKE,
  CHART_CURSOR_FILL,
  AnalyticsEmptyState
} from './analytics/AnalyticsEmptyState';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
  LabelList
} from 'recharts';
import { ArrowRight } from 'lucide-react';

interface RankingsViewProps {
  vendorAggs: DimensionAggregation[];
  routeAggs: DimensionAggregation[];
  productAggs: DimensionAggregation[];
  supervisorAggs: DimensionAggregation[];
  onSelectVendor?: (v: string) => void;
  onSelectRoute?: (r: string) => void;
  onSelectProduct?: (p: string) => void;
  onResetFilters?: () => void;
}

export const RankingsView: React.FC<RankingsViewProps> = ({
  vendorAggs,
  routeAggs,
  productAggs,
  supervisorAggs,
  onSelectVendor,
  onSelectRoute,
  onSelectProduct,
  onResetFilters
}) => {
  const [metricTab, setMetricTab] = useState<'facturacion' | 'toneladas' | 'cobertura'>('facturacion');

  const sortedVendors = [...vendorAggs].sort((a, b) => {
    if (metricTab === 'facturacion') return b.realFact - a.realFact;
    if (metricTab === 'toneladas') return b.realTon - a.realTon;
    return (b.cumplimientoCob || 0) - (a.cumplimientoCob || 0);
  });

  const sortedSupervisors = [...supervisorAggs].sort(
    (a, b) => (b.cumplimientoFact || 0) - (a.cumplimientoFact || 0)
  );

  const sortedRoutes = [...routeAggs]
    .filter(r => r.coberturaObj > 0)
    .sort((a, b) => (b.cumplimientoCob || 0) - (a.cumplimientoCob || 0));

  // Top 12 vendors for horizontal bar chart
  const vendorChartData = sortedVendors.slice(0, 12).map(v => {
    const value =
      metricTab === 'facturacion'
        ? Math.round(v.realFact / 1_000_000)
        : metricTab === 'toneladas'
        ? Math.round(v.realTon * 100) / 100
        : Math.round((v.cumplimientoCob || 0) * 10) / 10;

    const labelText =
      metricTab === 'facturacion'
        ? `₲${value.toLocaleString('es-PY')}M`
        : metricTab === 'toneladas'
        ? `${value.toLocaleString('es-PY', { maximumFractionDigits: 1 })}T`
        : formatPercent(value, 1);

    return {
      name: v.nombre,
      shortName: v.nombre.length > 18 ? `${v.nombre.slice(0, 17)}…` : v.nombre,
      value,
      labelText,
      realFact: v.realFact,
      realTon: v.realTon,
      cumplimientoFact: v.cumplimientoFact,
      cumplimientoCob: v.cumplimientoCob,
      subtexto: v.subtexto
    };
  });

  const vendorReferenceValue =
    metricTab === 'cobertura'
      ? 100
      : vendorChartData.length > 0
      ? Math.round((vendorChartData.reduce((acc, v) => acc + v.value, 0) / vendorChartData.length) * 10) / 10
      : 0;

  // Supervisor horizontal bar chart data (% cumplimiento)
  const supChartData = sortedSupervisors.map(s => {
    const cumplimiento = Math.round((s.cumplimientoFact || 0) * 10) / 10;
    return {
      name: s.nombre,
      shortName: s.nombre.length > 18 ? `${s.nombre.slice(0, 17)}…` : s.nombre,
      cumplimiento,
      labelText: formatPercent(cumplimiento, 1),
      realFact: s.realFact,
      objetivoFact: s.objetivoFact,
      deltaFact: s.deltaFact
    };
  });

  // Totals for vendor ranking table
  const totalVendorReal = sortedVendors.reduce((acc, v) => acc + v.realFact, 0);
  const totalVendorMeta = sortedVendors.reduce((acc, v) => acc + v.objetivoFact, 0);
  const totalVendorTon = sortedVendors.reduce((acc, v) => acc + v.realTon, 0);
  const totalVendorCumpl = totalVendorMeta > 0 ? (totalVendorReal / totalVendorMeta) * 100 : null;

  return (
    <div className="space-y-3.5 text-xs">
      {/* Compact Header Strip with Metric Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div>
          <h2 className="text-xs font-semibold tracking-tight text-[#0F172A]">
            Rankings de Desempeño & Concentración Pareto (80/20)
          </h2>
          <p className="text-[11px] text-[#64748B]">
            Comparativa ordenada descendentemente con etiquetas de valor y líneas de referencia
          </p>
        </div>

        <div className="inline-flex items-center rounded-[6px] bg-[#E2E8F0] p-0.5 text-[11px]">
          {(['facturacion', 'toneladas', 'cobertura'] as const).map(tab => (
            <button
              key={tab}
              type="button"
              onClick={() => setMetricTab(tab)}
              className={`rounded-[4px] px-2.5 py-1 font-medium transition-all cursor-pointer ${
                metricTab === tab
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {tab === 'facturacion' ? 'Facturación' : tab === 'toneladas' ? 'Volumen (Ton)' : 'Cobertura'}
            </button>
          ))}
        </div>
      </div>

      {/* ROW 1: TOP VENDEDORES HORIZONTAL BAR + PARETO 80/20 */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        {/* Top 12 Vendedores Horizontal Bar Chart (6 cols) */}
        <div className="lg:col-span-6 flex flex-col rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5 mb-3">
            <div>
              <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
                Top 12 Vendedores · {metricTab === 'facturacion' ? 'Facturación' : metricTab === 'toneladas' ? 'Volumen' : 'Cobertura'}
              </h3>
              <p className="text-[11px] text-[#64748B]">
                Línea punteada: {metricTab === 'cobertura' ? 'Meta 100%' : 'Promedio Top 12'}
              </p>
            </div>
            <span className="rounded-[4px] bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-medium text-[#475569] tabular-nums">
              {formatInteger(sortedVendors.length)} vendedores
            </span>
          </div>

          {vendorChartData.length === 0 ? (
            <AnalyticsEmptyState compact onResetFilters={onResetFilters} />
          ) : (
            <div className="h-72 w-full flex-1">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={vendorChartData}
                  layout="vertical"
                  margin={{ top: 10, right: 54, left: 4, bottom: 0 }}
                >
                  <CartesianGrid stroke={CHART_GRID_STROKE} horizontal={false} />
                  <XAxis
                    type="number"
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickFormatter={v =>
                      metricTab === 'facturacion'
                        ? `₲${Number(v).toLocaleString('es-PY')}M`
                        : metricTab === 'toneladas'
                        ? `${Number(v).toLocaleString('es-PY')}T`
                        : `${v}%`
                    }
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#475569' }}
                    width={132}
                  />
                  {vendorReferenceValue > 0 && (
                    <ReferenceLine
                      x={vendorReferenceValue}
                      stroke="#94A3B8"
                      strokeDasharray="4 4"
                      label={{
                        value: metricTab === 'cobertura' ? 'Meta 100%' : 'Prom.',
                        fill: '#64748B',
                        fontSize: 10,
                        fontWeight: 600,
                        position: 'top'
                      }}
                    />
                  )}
                  <Tooltip
                    cursor={{ fill: CHART_CURSOR_FILL }}
                    formatter={(_val: any, _name: any, item: any) => {
                      const v = item.payload;
                      return [
                        <div key="v" className="space-y-1 text-xs tabular-nums">
                          <div className="font-semibold text-[#0F172A]">{v.name}</div>
                          <div className="text-[#64748B]">
                            Facturación: <span className="font-medium text-[#0F172A]">{formatGuaranies(v.realFact)}</span>
                          </div>
                          <div className="text-[#64748B]">
                            Volumen: <span className="font-medium text-[#0F172A]">{formatTons(v.realTon, 2)}</span>
                          </div>
                          <div className="text-[#64748B]">
                            Cumpl. Meta:{' '}
                            <span
                              className={`font-semibold ${
                                (v.cumplimientoFact ?? 0) >= 100
                                  ? 'text-[#15803D]'
                                  : (v.cumplimientoFact ?? 0) >= 85
                                  ? 'text-[#B45309]'
                                  : 'text-[#B91C1C]'
                              }`}
                            >
                              {formatPercent(v.cumplimientoFact)}
                            </span>
                          </div>
                        </div>,
                        ''
                      ];
                    }}
                    labelFormatter={() => ''}
                    contentStyle={CHART_TOOLTIP_STYLE}
                  />
                  <Bar
                    dataKey="value"
                    barSize={14}
                    radius={[0, 3, 3, 0]}
                    onClick={(entry: any) => {
                      if (entry?.name) onSelectVendor?.(entry.name);
                    }}
                    cursor="pointer"
                  >
                    {vendorChartData.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={
                          metricTab === 'cobertura'
                            ? (entry.cumplimientoCob ?? 0) >= 100
                              ? '#16A34A'
                              : (entry.cumplimientoCob ?? 0) >= 85
                              ? '#D97706'
                              : '#DC2626'
                            : metricTab === 'toneladas'
                            ? '#0D9488'
                            : '#1D4ED8'
                        }
                        fillOpacity={idx < 3 ? 0.95 : 0.78}
                      />
                    ))}
                    <LabelList
                      dataKey="labelText"
                      position="right"
                      style={{ fontSize: 10, fill: '#475569', fontWeight: 600 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Pareto 80/20 Products (6 cols) */}
        <div className="lg:col-span-6">
          <ParetoChart
            products={productAggs}
            title="Concentración Pareto por Línea (80/20)"
            onSelectProduct={onSelectProduct}
            onResetFilters={onResetFilters}
          />
        </div>
      </div>

      {/* ROW 2: SUPERVISORES HORIZONTAL BAR + TOP RUTAS COBERTURA */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-12">
        {/* Supervisors Horizontal Bar Chart (7 cols) */}
        <div className="lg:col-span-7 rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2.5 mb-3">
            <div>
              <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
                Cumplimiento por Supervisor (%)
              </h3>
              <p className="text-[11px] text-[#64748B]">
                Referencia vertical en 100% de meta presupuestaria
              </p>
            </div>
            <span className="rounded-[4px] bg-[#F1F5F9] px-1.5 py-0.5 text-[11px] font-medium text-[#475569] tabular-nums">
              {formatInteger(sortedSupervisors.length)} supervisores
            </span>
          </div>

          {supChartData.length === 0 ? (
            <AnalyticsEmptyState compact onResetFilters={onResetFilters} />
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={supChartData}
                  layout="vertical"
                  margin={{ top: 10, right: 48, left: 4, bottom: 0 }}
                >
                  <CartesianGrid stroke={CHART_GRID_STROKE} horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, (max: number) => Math.max(115, Math.ceil(max / 10) * 10)]}
                    axisLine={{ stroke: '#E2E8F0' }}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    tickFormatter={v => `${v}%`}
                  />
                  <YAxis
                    type="category"
                    dataKey="shortName"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#475569' }}
                    width={136}
                  />
                  <ReferenceLine
                    x={100}
                    stroke="#94A3B8"
                    strokeDasharray="4 4"
                    label={{ value: 'Meta 100%', fill: '#64748B', fontSize: 10, fontWeight: 600, position: 'top' }}
                  />
                  <Tooltip
                    cursor={{ fill: CHART_CURSOR_FILL }}
                    formatter={(_val: any, _name: any, item: any) => {
                      const s = item.payload;
                      return [
                        <div key="s" className="space-y-1 text-xs tabular-nums">
                          <div className="font-semibold text-[#0F172A]">{s.name}</div>
                          <div className="text-[#64748B]">
                            Cumplimiento: <span className="text-[#0F172A] font-semibold">{formatPercent(s.cumplimiento, 1)}</span>
                          </div>
                          <div className="text-[#64748B]">
                            Real: {formatGuaranies(s.realFact, true)} · Meta: {formatGuaranies(s.objetivoFact, true)}
                          </div>
                        </div>,
                        ''
                      ];
                    }}
                    labelFormatter={() => ''}
                    contentStyle={CHART_TOOLTIP_STYLE}
                    labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                  />
                  <Bar dataKey="cumplimiento" barSize={15} radius={[0, 3, 3, 0]}>
                    {supChartData.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={
                          entry.cumplimiento >= 100
                            ? '#16A34A'
                            : entry.cumplimiento >= 85
                            ? '#D97706'
                            : '#DC2626'
                        }
                        fillOpacity={0.9}
                      />
                    ))}
                    <LabelList
                      dataKey="labelText"
                      position="right"
                      style={{ fontSize: 10, fill: '#475569', fontWeight: 600 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Top Routes Penetration Compact Table (5 cols) */}
        <div className="lg:col-span-5 rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
            <div>
              <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
                Líderes de Cobertura por Ruta
              </h3>
              <p className="text-[11px] text-[#64748B]">Top rutas por clientes efectivos</p>
            </div>
          </div>

          {sortedRoutes.length === 0 ? (
            <AnalyticsEmptyState compact onResetFilters={onResetFilters} />
          ) : (
            <div className="overflow-auto flex-1 max-h-[248px]">
              <table className="w-full text-left text-[13px] border-collapse">
                <thead className="sticky top-0 z-10 bg-[#F8FAFC] shadow-[inset_0_-1px_0_#E2E8F0]">
                  <tr className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                    <th className="py-2 px-3.5">Ruta</th>
                    <th className="py-2 px-3 text-right">Clientes</th>
                    <th className="py-2 px-3.5 text-right">Cobertura</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {sortedRoutes.slice(0, 8).map(r => (
                    <tr
                      key={r.clave}
                      onClick={() => onSelectRoute?.(r.clave)}
                      className="h-9 hover:bg-[#F8FAFC] cursor-pointer transition-colors"
                    >
                      <td className="py-1.5 px-3.5 max-w-[160px]">
                        <div className="font-medium text-[#0F172A] truncate">{r.clave}</div>
                        <div className="text-[11px] text-[#64748B] truncate" title={r.subtexto || ''}>
                          {r.subtexto}
                        </div>
                      </td>
                      <td className="py-1.5 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatInteger(r.clientesReal)} / {formatInteger(r.coberturaObj)}
                      </td>
                      <td className="py-1.5 px-3.5 text-right tabular-nums whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-[4px] px-1.5 py-0.5 text-xs font-semibold ${
                            (r.cumplimientoCob ?? 0) >= 100
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : (r.cumplimientoCob ?? 0) >= 85
                              ? 'bg-[#FEF3C7] text-[#B45309]'
                              : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          {formatPercent(r.cumplimientoCob)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ROW 3: FULL HIGH-DENSITY VENDOR LEADERBOARD TABLE */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
          <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
            Tabla Consolidada de Vendedores ({formatInteger(sortedVendors.length)})
          </h3>
        </div>

        {sortedVendors.length === 0 ? (
          <AnalyticsEmptyState onResetFilters={onResetFilters} />
        ) : (
          <div className="max-h-[400px] overflow-auto">
            <table className="w-full text-left text-[13px] border-collapse">
              <thead className="sticky top-0 z-20 bg-[#F8FAFC] shadow-[inset_0_-1px_0_#E2E8F0]">
                <tr className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                  <th className="sticky left-0 z-30 bg-[#F8FAFC] py-2.5 px-3.5 min-w-[200px]">Vendedor</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Facturación Real</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Meta (PYG)</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap min-w-[140px]">Cumplimiento</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Volumen (Ton)</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Cobertura</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {sortedVendors.map((v, idx) => {
                  const cFact = v.cumplimientoFact ?? 0;
                  const barColor =
                    v.cumplimientoFact === null
                      ? 'bg-[#2563EB]'
                      : cFact >= 100
                      ? 'bg-[#16A34A]'
                      : cFact >= 85
                      ? 'bg-[#D97706]'
                      : 'bg-[#DC2626]';
                  const pctColor =
                    v.cumplimientoFact === null
                      ? 'text-[#334155]'
                      : cFact >= 100
                      ? 'text-[#15803D]'
                      : cFact >= 85
                      ? 'text-[#B45309]'
                      : 'text-[#B91C1C]';

                  return (
                    <tr key={v.clave} className="group h-9 hover:bg-[#F8FAFC] text-[#0F172A] transition-colors">
                      <td className="sticky left-0 z-10 bg-[#FFFFFF] group-hover:bg-[#F8FAFC] py-2 px-3.5 max-w-[240px] transition-colors">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-5 shrink-0 text-[11px] font-medium text-[#64748B] tabular-nums">{idx + 1}.</span>
                          <div className="min-w-0">
                            <div className="truncate font-medium text-[#0F172A]" title={v.nombre}>
                              {v.nombre}
                            </div>
                            {v.subtexto && (
                              <div className="truncate text-[11px] text-[#64748B]" title={v.subtexto}>
                                {v.subtexto}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right font-medium tabular-nums whitespace-nowrap">
                        {formatGuaranies(v.realFact)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatGuaranies(v.objetivoFact)}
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
                            {formatPercent(v.cumplimientoFact)}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatTons(v.realTon, 2)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatPercent(v.cumplimientoCob)}
                      </td>
                      <td className="py-2 px-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectVendor?.(v.nombre)}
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
                    Total ({formatInteger(sortedVendors.length)})
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">{formatGuaranies(totalVendorReal)}</td>
                  <td className="py-2 px-3 text-right text-[#475569] whitespace-nowrap">{formatGuaranies(totalVendorMeta)}</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <span className={(totalVendorCumpl ?? 0) >= 100 ? 'text-[#15803D]' : (totalVendorCumpl ?? 0) >= 85 ? 'text-[#B45309]' : 'text-[#B91C1C]'}>
                      {formatPercent(totalVendorCumpl)}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right text-[#475569] whitespace-nowrap">{formatTons(totalVendorTon, 2)}</td>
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

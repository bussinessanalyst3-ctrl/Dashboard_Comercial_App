import React, { useState } from 'react';
import { DimensionAggregation, CommercialKPIs } from '../../types/commercial';
import {
  formatInteger,
  formatPercent,
  formatGuaranies
} from '../../services/dataNormalizer';
import {
  CHART_TOOLTIP_STYLE,
  CHART_TOOLTIP_LABEL_STYLE,
  CHART_GRID_STROKE,
  CHART_CURSOR_FILL,
  AnalyticsEmptyState
} from './AnalyticsEmptyState';
import { Search, ArrowUpDown, ArrowRight } from 'lucide-react';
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

interface CoverageIntelligenceViewProps {
  routeAggs: DimensionAggregation[];
  supervisorAggs: DimensionAggregation[];
  zoneAggs: DimensionAggregation[];
  kpis: CommercialKPIs;
  onSelectRoute: (r: string) => void;
  onResetFilters?: () => void;
}

type SortKey = 'nombre' | 'clientesReal' | 'coberturaObj' | 'cumplimientoCob' | 'realFact';

export const CoverageIntelligenceView: React.FC<CoverageIntelligenceViewProps> = ({
  routeAggs,
  kpis,
  onSelectRoute,
  onResetFilters
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('cumplimientoCob');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const sortedRoutes = [...routeAggs]
    .filter(r => r.coberturaObj > 0)
    .filter(r => {
      if (!searchTerm) return true;
      const q = searchTerm.toLowerCase();
      return (
        r.nombre.toLowerCase().includes(q) ||
        (r.subtexto && r.subtexto.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      const va = a[sortKey] ?? 0;
      const vb = b[sortKey] ?? 0;
      if (typeof va === 'string' && typeof vb === 'string') {
        return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      return sortDir === 'asc' ? Number(va) - Number(vb) : Number(vb) - Number(va);
    });

  // Top 14 routes sorted descending by coverage % for clean horizontal bar comparison
  const chartData = [...routeAggs]
    .filter(r => r.coberturaObj > 0)
    .sort((a, b) => (b.cumplimientoCob || 0) - (a.cumplimientoCob || 0))
    .slice(0, 14)
    .map(r => {
      const cumplimiento = Math.round((r.cumplimientoCob || 0) * 10) / 10;
      return {
        name: r.nombre,
        subtexto: r.subtexto,
        plan: r.coberturaObj,
        real: r.clientesReal,
        cumplimiento,
        labelText: formatPercent(cumplimiento, 1)
      };
    });

  const routesAboveTarget = routeAggs.filter(r => (r.cumplimientoCob || 0) >= 100).length;

  // Totals for footer
  const totalCliReal = sortedRoutes.reduce((acc, r) => acc + r.clientesReal, 0);
  const totalCobObj = sortedRoutes.reduce((acc, r) => acc + r.coberturaObj, 0);
  const totalCliGap = totalCliReal - totalCobObj;
  const totalCumplCob = totalCobObj > 0 ? (totalCliReal / totalCobObj) * 100 : null;
  const totalFact = sortedRoutes.reduce((acc, r) => acc + r.realFact, 0);

  const getSortIconClass = (key: SortKey) =>
    sortKey === key ? 'h-3 w-3 text-[#1D4ED8]' : 'h-3 w-3 text-[#64748B]';

  const covGlobal = kpis.cumplimientoCobertura ?? 0;

  return (
    <div className="space-y-3.5">
      {/* Compact 4-Card KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
            Cobertura Global
          </div>
          <div className="mt-1.5 text-xl font-semibold text-[#0F172A] tabular-nums">
            {formatPercent(kpis.cumplimientoCobertura)}
          </div>
          <div className="mt-2 h-[5px] w-full rounded-full bg-[#E2E8F0] overflow-hidden">
            <div
              className={`h-full rounded-full ${
                covGlobal >= 100 ? 'bg-[#16A34A]' : covGlobal >= 85 ? 'bg-[#D97706]' : 'bg-[#DC2626]'
              }`}
              style={{ width: `${Math.min(Math.max(covGlobal, 0), 100)}%` }}
            />
          </div>
        </div>

        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
            Clientes Atendidos
          </div>
          <div className="mt-1.5 text-xl font-semibold text-[#0F172A] tabular-nums">
            {formatInteger(kpis.clientesReales)}
          </div>
          <div className="mt-1.5 text-[11px] text-[#64748B] tabular-nums">
            Brecha:{' '}
            <span className={`font-semibold ${kpis.diferenciaCobertura >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}`}>
              {kpis.diferenciaCobertura >= 0 ? '▲' : '▼'} {kpis.diferenciaCobertura > 0 ? '+' : ''}
              {formatInteger(kpis.diferenciaCobertura)} clientes
            </span>
          </div>
        </div>

        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
            Objetivo de Cobertura
          </div>
          <div className="mt-1.5 text-xl font-semibold text-[#0F172A] tabular-nums">
            {formatInteger(kpis.coberturaPlanificada)}
          </div>
          <div className="mt-1.5 text-[11px] text-[#64748B] tabular-nums">
            Cartera planificada en {formatInteger(routeAggs.length)} rutas
          </div>
        </div>

        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
            Rutas en Meta (&ge;100%)
          </div>
          <div className="mt-1.5 text-xl font-semibold text-[#0F172A] tabular-nums">
            {formatInteger(routesAboveTarget)}{' '}
            <span className="text-sm font-normal text-[#64748B]">/ {formatInteger(routeAggs.length)}</span>
          </div>
          <div className="mt-1.5 text-[11px] text-[#64748B]">
            Circuitos con penetración objetivo
          </div>
        </div>
      </div>

      {/* HORIZONTAL BAR CHART: COBERTURA % POR RUTA */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5 mb-3">
          <div>
            <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
              Cumplimiento de Cobertura por Ruta (Top 14)
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Porcentaje de clientes reales frente a objetivo planificado
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-medium text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#16A34A]" /> &ge;100%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#D97706]" /> 85%–99%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[#DC2626]" /> &lt;85%
            </span>
          </div>
        </div>

        {chartData.length === 0 ? (
          <AnalyticsEmptyState compact onResetFilters={onResetFilters} />
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 10, right: 48, left: 4, bottom: 0 }}
              >
                <CartesianGrid stroke={CHART_GRID_STROKE} horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, (dataMax: number) => Math.max(115, Math.ceil(dataMax / 10) * 10)]}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={v => `${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#475569' }}
                  width={82}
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
                    const r = item.payload;
                    return [
                      <div key="cov" className="space-y-1 text-xs tabular-nums">
                        <div className="text-[#64748B]">
                          Cumplimiento:{' '}
                          <span className="font-semibold text-[#0F172A]">{formatPercent(r.cumplimiento, 1)}</span>
                        </div>
                        <div className="text-[#64748B]">
                          Clientes: <span className="font-medium text-[#0F172A]">{formatInteger(r.real)}</span> / {formatInteger(r.plan)}
                        </div>
                        {r.subtexto && <div className="text-[11px] text-[#64748B]">{r.subtexto}</div>}
                      </div>,
                      ''
                    ];
                  }}
                  contentStyle={CHART_TOOLTIP_STYLE}
                  labelStyle={CHART_TOOLTIP_LABEL_STYLE}
                />
                <Bar
                  dataKey="cumplimiento"
                  barSize={14}
                  radius={[0, 3, 3, 0]}
                  onClick={(entry: any) => {
                    if (entry?.name) onSelectRoute(entry.name);
                  }}
                  cursor="pointer"
                >
                  {chartData.map((entry, idx) => (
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

      {/* HIGH-DENSITY ROUTE COVERAGE TABLE */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-[#E2E8F0] px-4 py-3">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
              Penetración por Ruta y Vendedor
            </h3>
            <span className="text-[11px] font-medium text-[#64748B] tabular-nums">
              ({formatInteger(sortedRoutes.length)})
            </span>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              placeholder="Buscar ruta o vendedor..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="h-7 w-full rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] pl-8 pr-2.5 text-xs text-[#0F172A] placeholder:text-[#64748B] hover:border-[#CBD5E1] focus:border-[#1D4ED8] focus:outline-hidden"
            />
          </div>
        </div>

        {sortedRoutes.length === 0 ? (
          <AnalyticsEmptyState
            onResetFilters={searchTerm ? () => setSearchTerm('') : onResetFilters}
          />
        ) : (
          <div className="max-h-[440px] overflow-auto">
            <table className="w-full text-left text-[13px] border-collapse">
              <thead className="sticky top-0 z-20 bg-[#F8FAFC] shadow-[inset_0_-1px_0_#E2E8F0]">
                <tr className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                  <th
                    onClick={() => handleSort('nombre')}
                    className="sticky left-0 z-30 bg-[#F8FAFC] py-2.5 px-3.5 cursor-pointer hover:text-[#0F172A] min-w-[130px]"
                  >
                    <div className="flex items-center gap-1">
                      <span>Ruta</span>
                      <ArrowUpDown className={getSortIconClass('nombre')} />
                    </div>
                  </th>
                  <th className="py-2.5 px-3 min-w-[180px]">Vendedor / Supervisor</th>
                  <th onClick={() => handleSort('clientesReal')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>Reales</span>
                      <ArrowUpDown className={getSortIconClass('clientesReal')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('coberturaObj')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>Objetivo</span>
                      <ArrowUpDown className={getSortIconClass('coberturaObj')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('cumplimientoCob')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap min-w-[145px]">
                    <div className="flex items-center justify-end gap-1">
                      <span>Cobertura %</span>
                      <ArrowUpDown className={getSortIconClass('cumplimientoCob')} />
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Brecha</th>
                  <th onClick={() => handleSort('realFact')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>Facturación</span>
                      <ArrowUpDown className={getSortIconClass('realFact')} />
                    </div>
                  </th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {sortedRoutes.map(r => {
                  const pct = r.cumplimientoCob ?? 0;
                  const cliGap = r.clientesReal - r.coberturaObj;
                  const barColor =
                    pct >= 100 ? 'bg-[#16A34A]' : pct >= 85 ? 'bg-[#D97706]' : 'bg-[#DC2626]';
                  const pctColor =
                    pct >= 100 ? 'text-[#15803D]' : pct >= 85 ? 'text-[#B45309]' : 'text-[#B91C1C]';

                  return (
                    <tr key={r.clave} className="group h-9 hover:bg-[#F8FAFC] text-[#0F172A] transition-colors">
                      <td className="sticky left-0 z-10 bg-[#FFFFFF] group-hover:bg-[#F8FAFC] py-2 px-3.5 font-medium whitespace-nowrap transition-colors">
                        {r.clave}
                      </td>
                      <td className="py-2 px-3 text-[#64748B] max-w-[240px] truncate" title={r.subtexto || ''}>
                        {r.subtexto}
                      </td>
                      <td className="py-2 px-3 text-right font-medium tabular-nums whitespace-nowrap">
                        {formatInteger(r.clientesReal)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatInteger(r.coberturaObj)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <div className="h-[5px] w-14 rounded-full bg-[#E2E8F0] overflow-hidden shrink-0">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${Math.min(Math.max(pct, 0), 100)}%` }}
                            />
                          </div>
                          <span className={`font-semibold w-12 text-right ${pctColor}`}>
                            {formatPercent(r.cumplimientoCob)}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-[4px] px-1.5 py-0.5 text-xs font-semibold ${
                            cliGap >= 0 ? 'bg-[#DCFCE7] text-[#15803D]' : 'bg-[#FEE2E2] text-[#B91C1C]'
                          }`}
                        >
                          {cliGap >= 0 ? '▲' : '▼'} {cliGap > 0 ? '+' : ''}
                          {formatInteger(cliGap)}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatGuaranies(r.realFact, true)}
                      </td>
                      <td className="py-2 px-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectRoute(r.clave)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                        >
                          <span>Ver</span>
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
                    Total ({formatInteger(sortedRoutes.length)})
                  </td>
                  <td className="py-2 px-3" />
                  <td className="py-2 px-3 text-right whitespace-nowrap">{formatInteger(totalCliReal)}</td>
                  <td className="py-2 px-3 text-right text-[#475569] whitespace-nowrap">{formatInteger(totalCobObj)}</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <span className={(totalCumplCob ?? 0) >= 100 ? 'text-[#15803D]' : (totalCumplCob ?? 0) >= 85 ? 'text-[#B45309]' : 'text-[#B91C1C]'}>
                      {formatPercent(totalCumplCob)}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <span className={totalCliGap >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                      {totalCliGap >= 0 ? '▲' : '▼'} {totalCliGap > 0 ? '+' : ''}
                      {formatInteger(totalCliGap)}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right text-[#475569] whitespace-nowrap">
                    {formatGuaranies(totalFact, true)}
                  </td>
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

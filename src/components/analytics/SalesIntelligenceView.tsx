import React, { useState } from 'react';
import { DimensionAggregation, CommercialKPIs } from '../../types/commercial';
import {
  formatGuaranies,
  formatTons,
  formatPercent,
  formatInteger
} from '../../services/dataNormalizer';
import {
  CHART_TOOLTIP_STYLE,
  CHART_GRID_STROKE,
  AnalyticsEmptyState
} from './AnalyticsEmptyState';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  Cell,
  ReferenceLine
} from 'recharts';
import { Search, ArrowUpDown, ArrowRight } from 'lucide-react';

interface SalesIntelligenceViewProps {
  productAggs: DimensionAggregation[];
  routeAggs: DimensionAggregation[];
  zoneAggs: DimensionAggregation[];
  kpis: CommercialKPIs;
  onSelectProduct: (p: string) => void;
  onSelectRoute: (r: string) => void;
  onResetFilters?: () => void;
}

type SortKey = 'nombre' | 'realFact' | 'objetivoFact' | 'cumplimientoFact' | 'realTon' | 'cumplimientoTon';

export const SalesIntelligenceView: React.FC<SalesIntelligenceViewProps> = ({
  productAggs,
  kpis,
  onSelectProduct,
  onResetFilters
}) => {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('realFact');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const sortedProducts = [...productAggs]
    .filter(p => !search || p.nombre.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => {
      const va = a[sortKey] ?? 0;
      const vb = b[sortKey] ?? 0;
      if (typeof va === 'string' && typeof vb === 'string') {
        return sortDir === 'asc' ? va.localeCompare(vb) : vb.localeCompare(va);
      }
      return sortDir === 'asc' ? Number(va) - Number(vb) : Number(vb) - Number(va);
    });

  const scatterData = productAggs.map(p => ({
    name: p.nombre,
    toneladas: p.realTon,
    facturacionM: Math.round(p.realFact / 1_000_000),
    facturacionRaw: p.realFact,
    cumplimiento: p.cumplimientoFact || 0,
    pricePerTon: p.realTon > 0 ? Math.round(p.realFact / p.realTon) : 0
  }));

  const avgTon = scatterData.length > 0
    ? scatterData.reduce((acc, s) => acc + s.toneladas, 0) / scatterData.length
    : 0;
  const avgFactM = scatterData.length > 0
    ? scatterData.reduce((acc, s) => acc + s.facturacionM, 0) / scatterData.length
    : 0;

  // Totals for table footer
  const totalRealFact = sortedProducts.reduce((acc, p) => acc + p.realFact, 0);
  const totalObjFact = sortedProducts.reduce((acc, p) => acc + p.objetivoFact, 0);
  const totalRealTon = sortedProducts.reduce((acc, p) => acc + p.realTon, 0);
  const totalObjTon = sortedProducts.reduce((acc, p) => acc + p.objetivoTon, 0);
  const totalCumplFact = totalObjFact > 0 ? (totalRealFact / totalObjFact) * 100 : null;
  const totalCumplTon = totalObjTon > 0 ? (totalRealTon / totalObjTon) * 100 : null;
  const avgPriceTotal = totalRealTon > 0 ? Math.round(totalRealFact / totalRealTon) : 0;

  const dominantLine = [...productAggs].sort((a, b) => b.realFact - a.realFact)[0];
  const avgPriceOverall =
    kpis.ventasToneladas > 0 ? Math.round(kpis.ventasFacturacion / kpis.ventasToneladas) : 0;
  const linesOnTarget = productAggs.filter(p => (p.cumplimientoFact || 0) >= 100).length;

  const getSortIconClass = (key: SortKey) =>
    sortKey === key ? 'h-3 w-3 text-[#1D4ED8]' : 'h-3 w-3 text-[#64748B]';

  return (
    <div className="space-y-3.5">
      {/* Compact 4-Card KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
            Facturación Real
          </div>
          <div
            className="mt-1.5 text-xl font-semibold text-[#0F172A] tabular-nums truncate"
            title={formatGuaranies(kpis.ventasFacturacion)}
          >
            {formatGuaranies(kpis.ventasFacturacion, true)}
          </div>
          <div className="mt-1.5 text-[11px] text-[#64748B] tabular-nums">
            Volumen: <span className="font-medium text-[#334155]">{formatTons(kpis.ventasToneladas, 2)}</span>
          </div>
        </div>

        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
            Línea Principal
          </div>
          <div className="mt-1.5 text-base font-semibold text-[#0F172A] truncate" title={dominantLine?.nombre || 'N/D'}>
            {dominantLine?.nombre || 'N/D'}
          </div>
          <div className="mt-1.5 text-[11px] text-[#64748B] tabular-nums">
            {dominantLine ? `${formatGuaranies(dominantLine.realFact, true)} · ${formatTons(dominantLine.realTon, 2)}` : 'Sin datos'}
          </div>
        </div>

        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
            Valorización / Tonelada
          </div>
          <div
            className="mt-1.5 text-xl font-semibold text-[#0F172A] tabular-nums"
            title={formatGuaranies(avgPriceOverall)}
          >
            {formatGuaranies(avgPriceOverall, true)}
          </div>
          <div className="mt-1.5 text-[11px] text-[#64748B]">
            Precio medio efectivo por tonelada
          </div>
        </div>

        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-4 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#64748B]">
            Líneas en Meta (&ge;100%)
          </div>
          <div className="mt-1.5 text-xl font-semibold text-[#0F172A] tabular-nums">
            {formatInteger(linesOnTarget)}{' '}
            <span className="text-sm font-normal text-[#64748B]">/ {formatInteger(productAggs.length)}</span>
          </div>
          <div className="mt-1.5 text-[11px] text-[#64748B]">
            Cumplimiento de catálogo activo
          </div>
        </div>
      </div>

      {/* SCATTER PLOT: VOLUMEN (Ton) vs FACTURACIÓN (PYG) */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2.5 mb-3">
          <div>
            <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
              Dispersión de Portafolio · Volumen (Ton) vs. Facturación (PYG)
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Relación de volumen despachado y valor generado con líneas promedio de referencia
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-medium text-[#475569]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" /> &ge;100%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D97706]" /> 85%–99%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" /> &lt;85%
            </span>
          </div>
        </div>

        {scatterData.length === 0 ? (
          <AnalyticsEmptyState compact onResetFilters={onResetFilters} />
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 12, right: 16, bottom: 16, left: 4 }}>
                <CartesianGrid stroke={CHART_GRID_STROKE} />
                <XAxis
                  type="number"
                  dataKey="toneladas"
                  name="Toneladas"
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={v => `${Number(v).toLocaleString('es-PY')}T`}
                />
                <YAxis
                  type="number"
                  dataKey="facturacionM"
                  name="Facturación"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  tickFormatter={v => `₲${Number(v).toLocaleString('es-PY')}M`}
                />
                {avgTon > 0 && <ReferenceLine x={avgTon} stroke="#94A3B8" strokeDasharray="4 4" />}
                {avgFactM > 0 && <ReferenceLine y={avgFactM} stroke="#94A3B8" strokeDasharray="4 4" />}
                <Tooltip
                  cursor={{ strokeDasharray: '3 3', stroke: '#CBD5E1' }}
                  formatter={(_val: any, _name: any, item: any) => {
                    const p = item.payload;
                    return [
                      <div key="scat" className="space-y-1 text-xs tabular-nums">
                        <div className="font-semibold text-[#0F172A]">{p.name}</div>
                        <div className="text-[#64748B]">
                          Facturación: <span className="text-[#0F172A] font-medium">{formatGuaranies(p.facturacionRaw)}</span>
                        </div>
                        <div className="text-[#64748B]">
                          Volumen: <span className="text-[#0F172A] font-medium">{formatTons(p.toneladas, 2)}</span>
                        </div>
                        <div className="text-[#64748B]">
                          Valor/Ton: <span className="text-[#1D4ED8] font-medium">{formatGuaranies(p.pricePerTon)}</span>
                        </div>
                        <div className="text-[#64748B]">
                          Cumplimiento:{' '}
                          <span
                            className={`font-semibold ${
                              p.cumplimiento >= 100
                                ? 'text-[#15803D]'
                                : p.cumplimiento >= 85
                                ? 'text-[#B45309]'
                                : 'text-[#B91C1C]'
                            }`}
                          >
                            {formatPercent(p.cumplimiento, 1)}
                          </span>
                        </div>
                      </div>,
                      ''
                    ];
                  }}
                  labelFormatter={() => ''}
                  contentStyle={CHART_TOOLTIP_STYLE}
                />
                <Scatter
                  data={scatterData}
                  onClick={(entry: any) => {
                    if (entry?.name) onSelectProduct(entry.name);
                  }}
                  cursor="pointer"
                >
                  {scatterData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={
                        entry.cumplimiento >= 100
                          ? '#16A34A'
                          : entry.cumplimiento >= 85
                          ? '#D97706'
                          : '#DC2626'
                      }
                      fillOpacity={0.9}
                      r={6}
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* HIGH-DENSITY PRODUCT TABLE */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-b border-[#E2E8F0] px-4 py-3">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
              Desglose por Línea de Producto
            </h3>
            <span className="text-[11px] font-medium text-[#64748B] tabular-nums">
              ({formatInteger(sortedProducts.length)})
            </span>
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              placeholder="Buscar línea..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="h-7 w-full rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] pl-8 pr-2.5 text-xs text-[#0F172A] placeholder:text-[#64748B] hover:border-[#CBD5E1] focus:border-[#1D4ED8] focus:outline-hidden"
            />
          </div>
        </div>

        {sortedProducts.length === 0 ? (
          <AnalyticsEmptyState
            onResetFilters={search ? () => setSearch('') : onResetFilters}
          />
        ) : (
          <div className="max-h-[440px] overflow-auto">
            <table className="w-full text-left text-[13px] border-collapse">
              <thead className="sticky top-0 z-20 bg-[#F8FAFC] shadow-[inset_0_-1px_0_#E2E8F0]">
                <tr className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                  <th
                    onClick={() => handleSort('nombre')}
                    className="sticky left-0 z-30 bg-[#F8FAFC] py-2.5 px-3.5 cursor-pointer hover:text-[#0F172A] min-w-[180px]"
                  >
                    <div className="flex items-center gap-1">
                      <span>Línea de Producto</span>
                      <ArrowUpDown className={getSortIconClass('nombre')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('realFact')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>Facturación Real</span>
                      <ArrowUpDown className={getSortIconClass('realFact')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('objetivoFact')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>Meta (PYG)</span>
                      <ArrowUpDown className={getSortIconClass('objetivoFact')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('cumplimientoFact')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap min-w-[140px]">
                    <div className="flex items-center justify-end gap-1">
                      <span>% Fact.</span>
                      <ArrowUpDown className={getSortIconClass('cumplimientoFact')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('realTon')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>Volumen Real</span>
                      <ArrowUpDown className={getSortIconClass('realTon')} />
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Meta Ton</th>
                  <th onClick={() => handleSort('cumplimientoTon')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>% Ton</span>
                      <ArrowUpDown className={getSortIconClass('cumplimientoTon')} />
                    </div>
                  </th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Valor / Ton</th>
                  <th className="py-2.5 px-3.5 text-right whitespace-nowrap">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {sortedProducts.map(p => {
                  const priceTon = p.realTon > 0 ? Math.round(p.realFact / p.realTon) : 0;
                  const cFact = p.cumplimientoFact ?? 0;
                  const cTon = p.cumplimientoTon ?? 0;
                  const barColor =
                    p.cumplimientoFact === null
                      ? 'bg-[#2563EB]'
                      : cFact >= 100
                      ? 'bg-[#16A34A]'
                      : cFact >= 85
                      ? 'bg-[#D97706]'
                      : 'bg-[#DC2626]';
                  const factColor =
                    p.cumplimientoFact === null
                      ? 'text-[#334155]'
                      : cFact >= 100
                      ? 'text-[#15803D]'
                      : cFact >= 85
                      ? 'text-[#B45309]'
                      : 'text-[#B91C1C]';
                  const tonColor =
                    p.cumplimientoTon === null
                      ? 'text-[#334155]'
                      : cTon >= 100
                      ? 'text-[#15803D]'
                      : cTon >= 85
                      ? 'text-[#B45309]'
                      : 'text-[#B91C1C]';

                  return (
                    <tr key={p.clave} className="group h-9 hover:bg-[#F8FAFC] text-[#0F172A] transition-colors">
                      <td className="sticky left-0 z-10 bg-[#FFFFFF] group-hover:bg-[#F8FAFC] py-2 px-3.5 font-medium max-w-[220px] truncate transition-colors" title={p.nombre}>
                        {p.nombre}
                      </td>
                      <td className="py-2 px-3 text-right font-medium tabular-nums whitespace-nowrap">
                        {formatGuaranies(p.realFact)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatGuaranies(p.objetivoFact)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <div className="h-[5px] w-14 rounded-full bg-[#E2E8F0] overflow-hidden shrink-0">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${Math.min(Math.max(cFact, 0), 100)}%` }}
                            />
                          </div>
                          <span className={`font-semibold w-12 text-right ${factColor}`}>
                            {formatPercent(p.cumplimientoFact)}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        {formatTons(p.realTon, 2)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                        {formatTons(p.objetivoTon, 2)}
                      </td>
                      <td className="py-2 px-3 text-right font-semibold tabular-nums whitespace-nowrap">
                        <span className={tonColor}>
                          {formatPercent(p.cumplimientoTon)}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right text-[#64748B] tabular-nums whitespace-nowrap" title={formatGuaranies(priceTon)}>
                        {formatGuaranies(priceTon, true)}
                      </td>
                      <td className="py-2 px-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(p.clave)}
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
                    Total ({formatInteger(sortedProducts.length)})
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
                  <td className="py-2 px-3 text-right text-[#475569] whitespace-nowrap">{formatGuaranies(avgPriceTotal, true)}</td>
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

import React, { useState } from 'react';
import { DimensionAggregation } from '../../types/commercial';
import {
  formatGuaranies,
  formatPercent,
  formatInteger
} from '../../services/dataNormalizer';
import { AnalyticsEmptyState } from './AnalyticsEmptyState';
import { Search, ArrowUpDown, ArrowRight } from 'lucide-react';

interface CommercialDiagnosisTableProps {
  routeAggs: DimensionAggregation[];
  productAggs: DimensionAggregation[];
  supervisorAggs: DimensionAggregation[];
  onSelectRoute: (routeCode: string) => void;
  onSelectProduct: (productName: string) => void;
  onSelectSupervisor: (supName: string) => void;
  onResetFilters?: () => void;
}

type DiagnosisView = 'rutas-brecha' | 'rutas-lideres' | 'productos' | 'supervisores';
type SortKey = 'nombre' | 'realFact' | 'objetivoFact' | 'cumplimientoFact' | 'deltaFact';

export const CommercialDiagnosisTable: React.FC<CommercialDiagnosisTableProps> = ({
  routeAggs,
  productAggs,
  supervisorAggs,
  onSelectRoute,
  onSelectProduct,
  onSelectSupervisor,
  onResetFilters
}) => {
  const [activeView, setActiveView] = useState<DiagnosisView>('rutas-brecha');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('deltaFact');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const deficitRoutes = [...routeAggs].filter(r => r.deltaFact < 0);
  const surplusRoutes = [...routeAggs].filter(r => r.deltaFact >= 0);

  const handleSwitchView = (view: DiagnosisView) => {
    setActiveView(view);
    setSearchTerm('');
    if (view === 'rutas-brecha') {
      setSortKey('deltaFact');
      setSortDir('asc');
    } else if (view === 'rutas-lideres') {
      setSortKey('deltaFact');
      setSortDir('desc');
    } else if (view === 'productos') {
      setSortKey('realFact');
      setSortDir('desc');
    } else {
      setSortKey('cumplimientoFact');
      setSortDir('desc');
    }
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const getRawDataset = (): DimensionAggregation[] => {
    switch (activeView) {
      case 'rutas-brecha':
        return deficitRoutes;
      case 'rutas-lideres':
        return surplusRoutes;
      case 'productos':
        return productAggs;
      case 'supervisores':
        return supervisorAggs;
    }
  };

  const filteredList = getRawDataset()
    .filter(item => {
      if (!searchTerm) return true;
      const q = searchTerm.toLowerCase();
      return (
        item.nombre.toLowerCase().includes(q) ||
        (item.subtexto && item.subtexto.toLowerCase().includes(q))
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

  // Totals across visible filtered dataset
  const totalReal = filteredList.reduce((acc, r) => acc + r.realFact, 0);
  const totalMeta = filteredList.reduce((acc, r) => acc + r.objetivoFact, 0);
  const totalDelta = totalReal - totalMeta;
  const totalCumpl = totalMeta > 0 ? (totalReal / totalMeta) * 100 : null;

  const tabs: { id: DiagnosisView; label: string; count: number }[] = [
    { id: 'rutas-brecha', label: 'Rutas con Brecha', count: deficitRoutes.length },
    { id: 'rutas-lideres', label: 'Rutas en Meta', count: surplusRoutes.length },
    { id: 'productos', label: 'Líneas de Producto', count: productAggs.length },
    { id: 'supervisores', label: 'Supervisores', count: supervisorAggs.length }
  ];

  const getSortIconClass = (key: SortKey) =>
    sortKey === key ? 'h-3 w-3 text-[#1D4ED8]' : 'h-3 w-3 text-[#64748B]';

  return (
    <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      {/* Compact Table Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 border-b border-[#E2E8F0] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h3 className="text-xs font-semibold tracking-tight text-[#0F172A]">
              Diagnóstico Operativo
            </h3>
          </div>

          {/* Segmented View Tabs */}
          <div className="inline-flex flex-wrap items-center rounded-[6px] bg-[#E2E8F0] p-0.5 text-[11px]">
            {tabs.map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSwitchView(t.id)}
                className={`rounded-[4px] px-2.5 py-1 font-medium transition-all cursor-pointer ${
                  activeView === t.id
                    ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {t.label}{' '}
                <span className="text-[#64748B] tabular-nums">({formatInteger(t.count)})</span>
              </button>
            ))}
          </div>
        </div>

        {/* Inline Search */}
        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]" />
          <input
            type="text"
            placeholder="Filtrar registros..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="h-7 w-full rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] pl-8 pr-2.5 text-xs text-[#0F172A] placeholder:text-[#64748B] hover:border-[#CBD5E1] focus:border-[#1D4ED8] focus:outline-hidden"
          />
        </div>
      </div>

      {/* High-Density Scrollable Table with Sticky Header, Sticky Left Column, and Sticky Totals */}
      {filteredList.length === 0 ? (
        <AnalyticsEmptyState
          message="Sin resultados para los filtros seleccionados."
          onResetFilters={
            searchTerm
              ? () => setSearchTerm('')
              : onResetFilters
          }
        />
      ) : (
        <div className="max-h-[420px] overflow-auto">
          <table className="w-full text-left text-[13px] border-collapse">
            <thead className="sticky top-0 z-20 bg-[#F8FAFC] shadow-[inset_0_-1px_0_#E2E8F0]">
              <tr className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#475569]">
                <th
                  onClick={() => handleSort('nombre')}
                  className="sticky left-0 z-30 bg-[#F8FAFC] py-2.5 px-3.5 cursor-pointer hover:text-[#0F172A] min-w-[190px]"
                >
                  <div className="flex items-center gap-1">
                    <span>Unidad</span>
                    <ArrowUpDown className={getSortIconClass('nombre')} />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('realFact')}
                  className="py-2.5 px-3.5 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Real (PYG)</span>
                    <ArrowUpDown className={getSortIconClass('realFact')} />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('objetivoFact')}
                  className="py-2.5 px-3.5 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Meta (PYG)</span>
                    <ArrowUpDown className={getSortIconClass('objetivoFact')} />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('cumplimientoFact')}
                  className="py-2.5 px-3.5 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap min-w-[150px]"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Cumplimiento</span>
                    <ArrowUpDown className={getSortIconClass('cumplimientoFact')} />
                  </div>
                </th>
                <th
                  onClick={() => handleSort('deltaFact')}
                  className="py-2.5 px-3.5 text-right cursor-pointer hover:text-[#0F172A] whitespace-nowrap"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>Brecha vs. Meta</span>
                    <ArrowUpDown className={getSortIconClass('deltaFact')} />
                  </div>
                </th>
                <th className="py-2.5 px-3.5 text-right whitespace-nowrap w-20">
                  Acción
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {filteredList.map(row => {
                const isPositive = row.deltaFact >= 0;
                const cFact = row.cumplimientoFact ?? 0;
                const barColor =
                  row.cumplimientoFact === null
                    ? 'bg-[#2563EB]'
                    : cFact >= 100
                    ? 'bg-[#16A34A]'
                    : cFact >= 85
                    ? 'bg-[#D97706]'
                    : 'bg-[#DC2626]';
                const pctColor =
                  row.cumplimientoFact === null
                    ? 'text-[#334155]'
                    : cFact >= 100
                    ? 'text-[#15803D]'
                    : cFact >= 85
                    ? 'text-[#B45309]'
                    : 'text-[#B91C1C]';

                return (
                  <tr
                    key={row.clave}
                    className="group h-9 hover:bg-[#F8FAFC] transition-colors text-[#0F172A]"
                  >
                    {/* Sticky Left Identifier */}
                    <td className="sticky left-0 z-10 bg-[#FFFFFF] group-hover:bg-[#F8FAFC] py-2 px-3.5 max-w-[240px] transition-colors">
                      <div className="truncate font-medium text-[#0F172A]" title={row.nombre}>
                        {row.nombre}
                      </div>
                      {row.subtexto && (
                        <div className="truncate text-[11px] text-[#64748B]" title={row.subtexto}>
                          {row.subtexto}
                        </div>
                      )}
                    </td>

                    <td className="py-2 px-3.5 text-right font-medium text-[#0F172A] tabular-nums whitespace-nowrap">
                      {formatGuaranies(row.realFact)}
                    </td>

                    <td className="py-2 px-3.5 text-right text-[#64748B] tabular-nums whitespace-nowrap">
                      {formatGuaranies(row.objetivoFact)}
                    </td>

                    {/* Inline Progress Bar + % */}
                    <td className="py-2 px-3.5 text-right tabular-nums whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2.5">
                        <div className="h-[5px] w-16 rounded-full bg-[#E2E8F0] overflow-hidden shrink-0">
                          <div
                            className={`h-full rounded-full ${barColor}`}
                            style={{ width: `${Math.min(Math.max(cFact, 0), 100)}%` }}
                          />
                        </div>
                        <span className={`font-semibold w-12 text-right ${pctColor}`}>
                          {formatPercent(row.cumplimientoFact)}
                        </span>
                      </div>
                    </td>

                    <td className="py-2 px-3.5 text-right tabular-nums whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-[4px] px-1.5 py-0.5 text-xs font-semibold ${
                          isPositive
                            ? 'bg-[#DCFCE7] text-[#15803D]'
                            : 'bg-[#FEE2E2] text-[#B91C1C]'
                        }`}
                      >
                        {isPositive ? '▲' : '▼'} {row.deltaFact > 0 ? '+' : ''}
                        {formatGuaranies(row.deltaFact, true)}
                      </span>
                    </td>

                    <td className="py-2 px-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          if (activeView === 'rutas-brecha' || activeView === 'rutas-lideres') {
                            onSelectRoute(row.clave);
                          } else if (activeView === 'productos') {
                            onSelectProduct(row.clave);
                          } else {
                            onSelectSupervisor(row.clave);
                          }
                        }}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                        title="Filtrar por este elemento"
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
                  Total ({formatInteger(filteredList.length)})
                </td>
                <td className="py-2 px-3.5 text-right whitespace-nowrap">
                  {formatGuaranies(totalReal)}
                </td>
                <td className="py-2 px-3.5 text-right text-[#475569] whitespace-nowrap">
                  {formatGuaranies(totalMeta)}
                </td>
                <td className="py-2 px-3.5 text-right whitespace-nowrap">
                  <span
                    className={
                      (totalCumpl ?? 0) >= 100
                        ? 'text-[#15803D]'
                        : (totalCumpl ?? 0) >= 85
                        ? 'text-[#B45309]'
                        : 'text-[#B91C1C]'
                    }
                  >
                    {formatPercent(totalCumpl)}
                  </span>
                </td>
                <td className="py-2 px-3.5 text-right whitespace-nowrap">
                  <span className={totalDelta >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                    {totalDelta >= 0 ? '▲' : '▼'} {totalDelta > 0 ? '+' : ''}
                    {formatGuaranies(totalDelta, true)}
                  </span>
                </td>
                <td className="py-2 px-3.5" />
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  );
};

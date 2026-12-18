import React, { useState } from 'react';
import { DimensionAggregation } from '../types/commercial';
import {
  formatGuaranies,
  formatTons,
  formatPercent,
  formatInteger
} from '../services/dataNormalizer';
import { AnalyticsEmptyState } from './analytics/AnalyticsEmptyState';
import { ArrowUpDown, Search, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

interface DimensionalAnalysisProps {
  zoneAggs: DimensionAggregation[];
  supervisorAggs: DimensionAggregation[];
  routeAggs: DimensionAggregation[];
  productAggs: DimensionAggregation[];
  vendorAggs: DimensionAggregation[];
  onResetFilters?: () => void;
}

type TabKey = 'zona' | 'supervisor' | 'ruta' | 'producto' | 'vendedor';

export const DimensionalAnalysis: React.FC<DimensionalAnalysisProps> = ({
  zoneAggs,
  supervisorAggs,
  routeAggs,
  productAggs,
  vendorAggs,
  onResetFilters
}) => {
  const [activeDimension, setActiveDimension] = useState<TabKey>('zona');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<keyof DimensionAggregation>('realFact');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const tabs: { key: TabKey; label: string; count: number }[] = [
    { key: 'zona', label: 'Zonas', count: zoneAggs.length },
    { key: 'supervisor', label: 'Supervisores', count: supervisorAggs.length },
    { key: 'ruta', label: 'Rutas', count: routeAggs.length },
    { key: 'producto', label: 'Productos', count: productAggs.length },
    { key: 'vendedor', label: 'Vendedores', count: vendorAggs.length }
  ];

  const getData = (): DimensionAggregation[] => {
    switch (activeDimension) {
      case 'zona':
        return zoneAggs;
      case 'supervisor':
        return supervisorAggs;
      case 'ruta':
        return routeAggs;
      case 'producto':
        return productAggs;
      case 'vendedor':
        return vendorAggs;
    }
  };

  const filteredData = getData().filter(d => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      d.nombre.toLowerCase().includes(q) ||
      (d.subtexto && d.subtexto.toLowerCase().includes(q))
    );
  });

  const sortedData = [...filteredData].sort((a, b) => {
    const valA = a[sortField] ?? 0;
    const valB = b[sortField] ?? 0;
    if (typeof valA === 'string' && typeof valB === 'string') {
      return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    return sortOrder === 'asc' ? Number(valA) - Number(valB) : Number(valB) - Number(valA);
  });

  const handleSort = (field: keyof DimensionAggregation) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  // Grand totals strictly from sums (untouched business logic)
  const totalObjTon = sortedData.reduce((acc, r) => acc + r.objetivoTon, 0);
  const totalRealTon = sortedData.reduce((acc, r) => acc + r.realTon, 0);
  const totalCumplTon = totalObjTon > 0 ? (totalRealTon / totalObjTon) * 100 : null;

  const totalObjFact = sortedData.reduce((acc, r) => acc + r.objetivoFact, 0);
  const totalRealFact = sortedData.reduce((acc, r) => acc + r.realFact, 0);
  const totalCumplFact = totalObjFact > 0 ? (totalRealFact / totalObjFact) * 100 : null;
  const totalDeltaFact = totalRealFact - totalObjFact;

  const isProduct = activeDimension === 'producto';
  const totalCobObj = isProduct ? 0 : sortedData.reduce((acc, r) => acc + r.coberturaObj, 0);
  const totalCliReal = isProduct ? 0 : sortedData.reduce((acc, r) => acc + r.clientesReal, 0);
  const totalCumplCob = !isProduct && totalCobObj > 0 ? (totalCliReal / totalCobObj) * 100 : null;

  // Preserved Excel export logic
  const exportCurrentTable = () => {
    const exportRows = sortedData.map(d => ({
      Dimensión: d.nombre,
      Referencia: d.subtexto || '',
      'Objetivo Toneladas': d.objetivoTon,
      'Real Toneladas': d.realTon,
      'Cumplimiento Ton %': d.cumplimientoTon ? d.cumplimientoTon.toFixed(2) : 'N/D',
      'Diferencia Toneladas': d.deltaTon,
      'Objetivo Facturación (PYG)': d.objetivoFact,
      'Real Facturación (PYG)': d.realFact,
      'Cumplimiento Fact %': d.cumplimientoFact ? d.cumplimientoFact.toFixed(2) : 'N/D',
      'Diferencia Facturación': d.deltaFact,
      'Cobertura Planificada': isProduct ? 'N/A' : d.coberturaObj,
      'Clientes Reales': isProduct ? 'N/A' : d.clientesReal,
      'Cumplimiento Cobertura %': isProduct ? 'N/A' : (d.cumplimientoCob ? d.cumplimientoCob.toFixed(2) : 'N/D')
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, `Analisis_${activeDimension.toUpperCase()}`);
    XLSX.writeFile(wb, `Analisis_${activeDimension}_${Date.now()}.xlsx`);
  };

  const getSortIconClass = (field: keyof DimensionAggregation) =>
    sortField === field ? 'h-3 w-3 text-[#3B82F6]' : 'h-3 w-3 text-[#64748B]';

  return (
    <div className="space-y-3.5">
      {/* Compact Dimensional Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 rounded-[8px] border border-[#1E293B] bg-[#111622] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex flex-wrap items-center rounded-[6px] border border-[#1E293B] bg-[#0B0F17] p-0.5 text-[11px]">
            {tabs.map(tab => {
              const isActive = activeDimension === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setActiveDimension(tab.key);
                    setSearchQuery('');
                  }}
                  className={`rounded-[4px] px-2.5 py-1 font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#3B82F6] text-white'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {tab.label}{' '}
                  <span className={`tabular-nums ${isActive ? 'text-blue-100' : 'text-[#64748B]'}`}>
                    ({formatInteger(tab.count)})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-52">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              placeholder={`Buscar en ${activeDimension}...`}
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="h-7 w-full rounded-[6px] border border-[#1E293B] bg-[#182030] pl-8 pr-2.5 text-xs text-[#F1F5F9] placeholder:text-[#64748B] focus:border-[#3B82F6] focus:outline-hidden"
            />
          </div>

          <button
            type="button"
            onClick={exportCurrentTable}
            className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[#1E293B] bg-[#182030] px-2.5 text-xs font-medium text-[#F1F5F9] hover:border-[#334155] hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-[#94A3B8]" />
            <span>Exportar Matriz</span>
          </button>
        </div>
      </div>

      {/* High-Density Dimensional Matrix Table */}
      <div className="rounded-[8px] border border-[#1E293B] bg-[#111622] overflow-hidden">
        {sortedData.length === 0 ? (
          <AnalyticsEmptyState
            onResetFilters={searchQuery ? () => setSearchQuery('') : onResetFilters}
          />
        ) : (
          <div className="max-h-[560px] overflow-auto">
            <table className="w-full text-left text-[13px] border-collapse">
              <thead className="sticky top-0 z-20 bg-[#111622] shadow-[inset_0_-1px_0_#1E293B]">
                <tr className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#94A3B8]">
                  <th
                    onClick={() => handleSort('nombre')}
                    className="sticky left-0 z-30 bg-[#111622] py-2.5 px-3.5 cursor-pointer hover:text-[#F1F5F9] min-w-[190px]"
                  >
                    <div className="flex items-center gap-1">
                      <span>{tabs.find(t => t.key === activeDimension)?.label.slice(0, -1) || 'Dimensión'}</span>
                      <ArrowUpDown className={getSortIconClass('nombre')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('realFact')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#F1F5F9] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>Facturación Real</span>
                      <ArrowUpDown className={getSortIconClass('realFact')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('objetivoFact')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#F1F5F9] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>Meta (PYG)</span>
                      <ArrowUpDown className={getSortIconClass('objetivoFact')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('cumplimientoFact')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#F1F5F9] whitespace-nowrap min-w-[145px]">
                    <div className="flex items-center justify-end gap-1">
                      <span>% Fact.</span>
                      <ArrowUpDown className={getSortIconClass('cumplimientoFact')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('deltaFact')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#F1F5F9] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>Brecha (PYG)</span>
                      <ArrowUpDown className={getSortIconClass('deltaFact')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('realTon')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#F1F5F9] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>Volumen / Meta</span>
                      <ArrowUpDown className={getSortIconClass('realTon')} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('cumplimientoTon')} className="py-2.5 px-3 text-right cursor-pointer hover:text-[#F1F5F9] whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <span>% Ton</span>
                      <ArrowUpDown className={getSortIconClass('cumplimientoTon')} />
                    </div>
                  </th>
                  {!isProduct && (
                    <th onClick={() => handleSort('cumplimientoCob')} className="py-2.5 px-3.5 text-right cursor-pointer hover:text-[#F1F5F9] whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <span>Cobertura</span>
                        <ArrowUpDown className={getSortIconClass('cumplimientoCob')} />
                      </div>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]">
                {sortedData.map(row => {
                  const cFact = row.cumplimientoFact ?? 0;
                  const cTon = row.cumplimientoTon ?? 0;
                  const cCob = row.cumplimientoCob ?? 0;
                  const barColor =
                    cFact >= 100 ? 'bg-[#10B981]' : cFact >= 90 ? 'bg-[#3B82F6]' : cFact >= 80 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]';
                  const factColor =
                    row.cumplimientoFact === null
                      ? 'text-[#64748B]'
                      : cFact >= 100
                      ? 'text-[#10B981]'
                      : cFact >= 90
                      ? 'text-[#3B82F6]'
                      : cFact >= 80
                      ? 'text-[#F59E0B]'
                      : 'text-[#EF4444]';

                  return (
                    <tr key={row.clave} className="group h-10 hover:bg-[#182030] transition-colors text-[#F1F5F9]">
                      <td className="sticky left-0 z-10 bg-[#111622] group-hover:bg-[#182030] py-2 px-3.5 max-w-[230px] transition-colors">
                        <div className="truncate font-medium text-[#F1F5F9]" title={row.nombre}>
                          {row.nombre}
                        </div>
                        {row.subtexto && (
                          <div className="truncate text-[11px] text-[#64748B]" title={row.subtexto}>
                            {row.subtexto}
                          </div>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right font-medium tabular-nums whitespace-nowrap">
                        {formatGuaranies(row.realFact)}
                      </td>
                      <td className="py-2 px-3 text-right text-[#94A3B8] tabular-nums whitespace-nowrap">
                        {formatGuaranies(row.objetivoFact)}
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <div className="h-[5px] w-14 rounded-full bg-[#182030] overflow-hidden shrink-0">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${Math.min(Math.max(cFact, 0), 100)}%` }}
                            />
                          </div>
                          <span className={`font-medium w-12 text-right ${factColor}`}>
                            {formatPercent(row.cumplimientoFact)}
                          </span>
                        </div>
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-[4px] px-1.5 py-0.5 text-xs font-medium ${
                            row.deltaFact >= 0
                              ? 'bg-[#10B981]/10 text-[#10B981]'
                              : 'bg-[#EF4444]/10 text-[#EF4444]'
                          }`}
                        >
                          {row.deltaFact > 0 ? '+' : ''}
                          {formatGuaranies(row.deltaFact, true)}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right tabular-nums whitespace-nowrap">
                        <div className="font-medium text-[#F1F5F9]">{formatTons(row.realTon, 2)}</div>
                        <div className="text-[11px] text-[#64748B]">{formatTons(row.objetivoTon, 2)}</div>
                      </td>
                      <td className="py-2 px-3 text-right font-medium tabular-nums whitespace-nowrap">
                        <span
                          className={
                            row.cumplimientoTon === null
                              ? 'text-[#64748B]'
                              : cTon >= 100
                              ? 'text-[#10B981]'
                              : cTon >= 90
                              ? 'text-[#3B82F6]'
                              : 'text-[#F59E0B]'
                          }
                        >
                          {formatPercent(row.cumplimientoTon)}
                        </span>
                      </td>
                      {!isProduct && (
                        <td className="py-2 px-3.5 text-right tabular-nums whitespace-nowrap">
                          <div className="text-[#F1F5F9]">
                            {formatInteger(row.clientesReal)}{' '}
                            <span className="text-[#64748B]">/ {formatInteger(row.coberturaObj)}</span>
                          </div>
                          <div
                            className={`text-[11px] font-medium ${
                              row.cumplimientoCob === null
                                ? 'text-[#64748B]'
                                : cCob >= 90
                                ? 'text-[#10B981]'
                                : 'text-[#F59E0B]'
                            }`}
                          >
                            {formatPercent(row.cumplimientoCob)}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="sticky bottom-0 z-20 bg-[#151C2C] shadow-[inset_0_1px_0_#334155]">
                <tr className="h-11 text-xs font-semibold text-[#F1F5F9] tabular-nums">
                  <td className="sticky left-0 z-30 bg-[#151C2C] py-2 px-3.5 text-[11px] uppercase tracking-[0.05em] text-[#94A3B8]">
                    Total ({formatInteger(sortedData.length)})
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">{formatGuaranies(totalRealFact)}</td>
                  <td className="py-2 px-3 text-right text-[#94A3B8] whitespace-nowrap">{formatGuaranies(totalObjFact)}</td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <span className={(totalCumplFact ?? 0) >= 100 ? 'text-[#10B981]' : 'text-[#F59E0B]'}>
                      {formatPercent(totalCumplFact)}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <span className={totalDeltaFact >= 0 ? 'text-[#10B981]' : 'text-[#EF4444]'}>
                      {totalDeltaFact > 0 ? '+' : ''}
                      {formatGuaranies(totalDeltaFact, true)}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <div>{formatTons(totalRealTon, 2)}</div>
                    <div className="text-[11px] font-normal text-[#94A3B8]">{formatTons(totalObjTon, 2)}</div>
                  </td>
                  <td className="py-2 px-3 text-right whitespace-nowrap">
                    <span className={(totalCumplTon ?? 0) >= 100 ? 'text-[#10B981]' : 'text-[#F59E0B]'}>
                      {formatPercent(totalCumplTon)}
                    </span>
                  </td>
                  {!isProduct && (
                    <td className="py-2 px-3.5 text-right whitespace-nowrap">
                      <div>
                        {formatInteger(totalCliReal)} / {formatInteger(totalCobObj)}
                      </div>
                      <div className="text-[11px] text-[#10B981]">{formatPercent(totalCumplCob)}</div>
                    </td>
                  )}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

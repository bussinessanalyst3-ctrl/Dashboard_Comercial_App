import React from 'react';
import { FilterState } from '../types/commercial';
import { formatPeriodDisplay } from '../services/dataNormalizer';
import { RotateCcw, Search, Info, X } from 'lucide-react';

interface GlobalFiltersProps {
  filters: FilterState;
  onFilterChange: (newFilters: FilterState) => void;
  availablePeriods: string[];
  availableZonas: string[];
  availableSupervisores: string[];
  availableRutas: string[];
  availableProductos: string[];
  availableVendedores: string[];
  totalRecordsMatching: {
    ventas: number;
    objetivos: number;
    cobertura: number;
  };
}

export const GlobalFilters: React.FC<GlobalFiltersProps> = ({
  filters,
  onFilterChange,
  availablePeriods,
  availableZonas,
  availableSupervisores,
  availableRutas,
  availableProductos,
  availableVendedores
}) => {
  const handleReset = () => {
    onFilterChange({
      periodo: availablePeriods.includes('sept-26') ? 'sept-26' : availablePeriods[0] || 'TODOS',
      zona: 'TODAS',
      supervisor: 'TODOS',
      codigoRuta: 'TODAS',
      producto: 'TODOS',
      vendedor: 'TODOS',
      busqueda: ''
    });
  };

  const hasActiveDimensionalFilters =
    filters.zona !== 'TODAS' ||
    filters.supervisor !== 'TODOS' ||
    filters.codigoRuta !== 'TODAS' ||
    filters.producto !== 'TODOS' ||
    filters.vendedor !== 'TODOS' ||
    filters.busqueda.trim() !== '';

  const selectBase =
    'h-7 min-w-0 flex-1 rounded-[6px] border px-2 text-xs transition-colors focus:border-[#1D4ED8] focus:outline-hidden cursor-pointer truncate';

  const getSelectStyle = (isActive: boolean) =>
    isActive
      ? `${selectBase} border-[#93C5FD] bg-[#EFF6FF] text-[#1D4ED8] font-medium`
      : `${selectBase} border-[#E2E8F0] bg-[#FFFFFF] text-[#475569] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A]`;

  return (
    <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-xs shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* Compact 1-Row Horizontal Filter Controls */}
      <div className="flex flex-wrap xl:flex-nowrap items-center gap-2">
        <div className="grid flex-1 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 min-w-0">
          {/* 1. Período */}
          <select
            aria-label="Filtrar por Período"
            value={filters.periodo}
            onChange={e => onFilterChange({ ...filters, periodo: e.target.value })}
            className={getSelectStyle(filters.periodo !== 'TODOS')}
          >
            <option value="TODOS">Período: Todos</option>
            {availablePeriods.map(p => (
              <option key={p} value={p}>
                {formatPeriodDisplay(p)}
              </option>
            ))}
          </select>

          {/* 2. Zona */}
          <select
            aria-label="Filtrar por Zona"
            value={filters.zona}
            onChange={e => onFilterChange({ ...filters, zona: e.target.value })}
            className={getSelectStyle(filters.zona !== 'TODAS')}
          >
            <option value="TODAS">Zona: Todas</option>
            {availableZonas.map(z => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>

          {/* 3. Supervisor */}
          <select
            aria-label="Filtrar por Supervisor"
            value={filters.supervisor}
            onChange={e => onFilterChange({ ...filters, supervisor: e.target.value })}
            className={getSelectStyle(filters.supervisor !== 'TODOS')}
          >
            <option value="TODOS">Supervisor: Todos</option>
            {availableSupervisores.map(s => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          {/* 4. Ruta */}
          <select
            aria-label="Filtrar por Ruta"
            value={filters.codigoRuta}
            onChange={e => onFilterChange({ ...filters, codigoRuta: e.target.value })}
            className={getSelectStyle(filters.codigoRuta !== 'TODAS')}
          >
            <option value="TODAS">Ruta: Todas</option>
            {availableRutas.map(r => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>

          {/* 5. Línea */}
          <select
            aria-label="Filtrar por Línea de Producto"
            value={filters.producto}
            onChange={e => onFilterChange({ ...filters, producto: e.target.value })}
            className={getSelectStyle(filters.producto !== 'TODOS')}
          >
            <option value="TODOS">Línea: Todas</option>
            {availableProductos.map(p => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {/* 6. Vendedor */}
          <select
            aria-label="Filtrar por Vendedor"
            value={filters.vendedor}
            onChange={e => onFilterChange({ ...filters, vendedor: e.target.value })}
            className={getSelectStyle(filters.vendedor !== 'TODOS')}
          >
            <option value="TODOS">Vendedor: Todos</option>
            {availableVendedores.map(v => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </div>

        {/* Compact Search Input */}
        <div className="relative w-full sm:w-44 xl:w-48 shrink-0">
          <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]" />
          <input
            type="text"
            placeholder="Buscar..."
            value={filters.busqueda}
            onChange={e => onFilterChange({ ...filters, busqueda: e.target.value })}
            className="h-7 w-full rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] pl-7 pr-6 text-xs text-[#0F172A] placeholder:text-[#64748B] hover:border-[#CBD5E1] focus:border-[#1D4ED8] focus:outline-hidden transition-colors"
          />
          {filters.busqueda && (
            <button
              onClick={() => onFilterChange({ ...filters, busqueda: '' })}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              aria-label="Limpiar búsqueda"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Quick Clear Filters Button */}
        {hasActiveDimensionalFilters && (
          <button
            onClick={handleReset}
            className="inline-flex h-7 shrink-0 items-center gap-1 rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] px-2 text-xs font-medium text-[#475569] hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors cursor-pointer"
            title="Limpiar filtros activos"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Limpiar filtros</span>
          </button>
        )}
      </div>

      {/* Granularity notice only when Product filter is active */}
      {filters.producto !== 'TODOS' && (
        <div className="mt-2 flex items-center gap-2 border-t border-[#F1F5F9] pt-1.5 text-[11px] font-medium text-[#B45309]">
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">
            Cobertura por ruta: DB_Cobertura mide clientes por ruta sin desglose por línea de producto.
          </span>
        </div>
      )}
    </div>
  );
};

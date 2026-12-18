import React from 'react';
import { Menu, Download, Calendar, SlidersHorizontal } from 'lucide-react';
import { VentaRecord, ObjetivoRecord, CoberturaRecord } from '../types/commercial';
import { formatPeriodDisplay, exportToExcel } from '../services/dataNormalizer';
import { ActiveTab, TAB_TITLES } from './Sidebar';

interface HeaderProps {
  activeTab: ActiveTab;
  onOpenMobileMenu: () => void;
  currentPeriod: string;
  availablePeriods: string[];
  onPeriodChange: (period: string) => void;
  supabaseConnected: boolean;
  ventas: VentaRecord[];
  objetivos: ObjetivoRecord[];
  cobertura: CoberturaRecord[];
  showFiltersToggle: boolean;
  onToggleFilters?: () => void;
  isFiltersOpen?: boolean;
  activeFiltersCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onOpenMobileMenu,
  currentPeriod,
  availablePeriods,
  onPeriodChange,
  supabaseConnected,
  ventas,
  objetivos,
  cobertura,
  showFiltersToggle,
  onToggleFilters,
  isFiltersOpen,
  activeFiltersCount
}) => {
  const handleExportFilteredExcel = () => {
    exportToExcel(
      objetivos,
      ventas,
      cobertura,
      `Analytics_Studio_${currentPeriod}_${Date.now()}.xlsx`
    );
  };

  const moduleTitle = TAB_TITLES[activeTab] || 'Overview';
  const syncTooltip = supabaseConnected
    ? 'Supabase Sync: Conectado a PostgreSQL'
    : 'Almacenamiento local activo (sin conexión Supabase)';

  return (
    <header className="sticky top-0 z-30 flex h-12 shrink-0 w-full items-center justify-between border-b border-[#1E293B] bg-[#0B0F17]/95 px-4 backdrop-blur-xs lg:px-5">
      {/* Left: Mobile Trigger + Active Module Title + Quick Period Selector */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#1E293B] bg-[#111622] text-[#94A3B8] hover:bg-[#182030] hover:text-[#F1F5F9] lg:hidden transition-colors"
          aria-label="Abrir navegación"
        >
          <Menu className="h-4 w-4" />
        </button>

        <h1 className="truncate text-sm font-semibold tracking-tight text-[#F1F5F9]">
          {moduleTitle}
        </h1>

        <span className="hidden sm:block h-4 w-px bg-[#1E293B]" />

        {/* Quick Period Selector */}
        <div className="relative hidden sm:flex items-center">
          <Calendar className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-[#64748B]" />
          <select
            aria-label="Selector rápido de período"
            value={currentPeriod}
            onChange={(e) => onPeriodChange(e.target.value)}
            className="h-7 rounded-[6px] border border-[#1E293B] bg-[#182030] pl-7 pr-6 text-xs font-medium text-[#F1F5F9] hover:border-[#334155] focus:border-[#3B82F6] focus:outline-hidden transition-colors cursor-pointer"
          >
            <option value="TODOS">Todos los períodos</option>
            {availablePeriods.map((p) => (
              <option key={p} value={p}>
                {formatPeriodDisplay(p)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Right: Filters Toggle + Export Excel + Discrete Supabase Sync Dot */}
      <div className="flex items-center gap-2 text-xs">
        {showFiltersToggle && onToggleFilters && (
          <button
            onClick={onToggleFilters}
            className={`inline-flex h-7 items-center gap-1.5 rounded-[6px] border px-2.5 text-xs font-medium transition-colors cursor-pointer ${
              isFiltersOpen
                ? 'border-[#3B82F6]/40 bg-[#3B82F6]/12 text-[#F1F5F9]'
                : 'border-[#1E293B] bg-[#182030] text-[#94A3B8] hover:border-[#334155] hover:text-[#F1F5F9]'
            }`}
          >
            <SlidersHorizontal className={`h-3.5 w-3.5 ${isFiltersOpen ? 'text-[#3B82F6]' : 'text-[#64748B]'}`} />
            <span className="hidden sm:inline">Filtros</span>
            {activeFiltersCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-[4px] bg-[#3B82F6] px-1 text-[10px] font-semibold text-white tabular-nums">
                {activeFiltersCount}
              </span>
            )}
          </button>
        )}

        <button
          onClick={handleExportFilteredExcel}
          className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[#1E293B] bg-[#182030] px-2.5 text-xs font-medium text-[#F1F5F9] hover:border-[#334155] hover:bg-[#1E293B] transition-colors cursor-pointer"
          title="Exportar Excel con las 3 hojas del período activo"
        >
          <Download className="h-3.5 w-3.5 text-[#94A3B8]" />
          <span className="hidden sm:inline">Exportar Excel</span>
        </button>

        {/* Sole Discrete Supabase Sync Status Dot + Tooltip */}
        <div className="group relative flex items-center">
          <div
            tabIndex={0}
            aria-label={syncTooltip}
            title={syncTooltip}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#1E293B] bg-[#111622] hover:border-[#334155] transition-colors cursor-default"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                supabaseConnected ? 'bg-[#10B981]' : 'bg-[#64748B]'
              }`}
            />
          </div>
          <div className="pointer-events-none absolute right-0 top-9 z-50 whitespace-nowrap rounded-[6px] border border-[#334155] bg-[#0F172A] px-2.5 py-1.5 text-[11px] font-medium text-[#F1F5F9] opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  supabaseConnected ? 'bg-[#10B981]' : 'bg-[#64748B]'
                }`}
              />
              {supabaseConnected ? 'Supabase Sync' : 'Local Storage'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};

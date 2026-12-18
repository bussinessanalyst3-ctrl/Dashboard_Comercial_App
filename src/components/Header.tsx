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
    <header className="sticky top-0 z-30 flex h-12 shrink-0 w-full items-center justify-between border-b border-[#E2E8F0] bg-[#FFFFFF] px-4 lg:px-5">
      {/* Left: Mobile Trigger + Active Module Title + Quick Period Selector */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] lg:hidden transition-colors"
          aria-label="Abrir navegación"
        >
          <Menu className="h-4 w-4" />
        </button>

        <h1 className="truncate text-sm font-semibold tracking-tight text-[#0F172A]">
          {moduleTitle}
        </h1>

        <span className="hidden sm:block h-4 w-px bg-[#E2E8F0]" />

        {/* Quick Period Selector */}
        <div className="relative hidden sm:flex items-center">
          <Calendar className="pointer-events-none absolute left-2 h-3.5 w-3.5 text-[#64748B]" />
          <select
            aria-label="Selector rápido de período"
            value={currentPeriod}
            onChange={(e) => onPeriodChange(e.target.value)}
            className="h-7 rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] pl-7 pr-6 text-xs font-medium text-[#0F172A] hover:border-[#CBD5E1] focus:border-[#1D4ED8] focus:outline-hidden transition-colors cursor-pointer"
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
                ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                : 'border-[#E2E8F0] bg-[#FFFFFF] text-[#475569] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
            }`}
          >
            <SlidersHorizontal className={`h-3.5 w-3.5 ${isFiltersOpen ? 'text-[#1D4ED8]' : 'text-[#64748B]'}`} />
            <span className="hidden sm:inline">Filtros</span>
            {activeFiltersCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-[4px] bg-[#1D4ED8] px-1 text-[10px] font-semibold text-white tabular-nums">
                {activeFiltersCount}
              </span>
            )}
          </button>
        )}

        <button
          onClick={handleExportFilteredExcel}
          className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] px-2.5 text-xs font-medium text-[#0F172A] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
          title="Exportar Excel con las 3 hojas del período activo"
        >
          <Download className="h-3.5 w-3.5 text-[#64748B]" />
          <span className="hidden sm:inline">Exportar Excel</span>
        </button>

        {/* Sole Discrete Supabase Sync Status Dot + White Executive Tooltip */}
        <div className="group relative flex items-center">
          <div
            tabIndex={0}
            aria-label={syncTooltip}
            title={syncTooltip}
            className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] hover:border-[#CBD5E1] hover:bg-[#F8FAFC] transition-colors cursor-default"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                supabaseConnected ? 'bg-[#16A34A]' : 'bg-[#94A3B8]'
              }`}
            />
          </div>
          <div className="pointer-events-none absolute right-0 top-9 z-50 whitespace-nowrap rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-2.5 py-1.5 text-[11px] font-medium text-[#0F172A] opacity-0 shadow-[0_4px_12px_rgba(15,23,42,0.08)] transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  supabaseConnected ? 'bg-[#16A34A]' : 'bg-[#94A3B8]'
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

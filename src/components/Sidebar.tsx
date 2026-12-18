import React from 'react';
import {
  LayoutDashboard,
  Award,
  CalendarDays,
  FileSpreadsheet,
  History,
  Database,
  X,
  Target,
  Users,
  Activity,
  BarChart2,
  LogOut,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen
} from 'lucide-react';
import { UserProfile } from '../types/commercial';

export type ActiveTab =
  | 'overview'
  | 'sales'
  | 'goals'
  | 'coverage'
  | 'rankings'
  | 'history'
  | 'import'
  | 'users'
  | 'audit'
  | 'supabase';

export const TAB_TITLES: Record<ActiveTab, string> = {
  overview: 'Overview',
  sales: 'Sales Intelligence',
  goals: 'Objetivos & Varianza',
  coverage: 'Cobertura',
  rankings: 'Rankings & Pareto',
  history: 'Historial',
  import: 'Data Management',
  users: 'Usuarios y Roles',
  audit: 'Auditoría',
  supabase: 'Base de Datos / SQL'
};

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  currentUser: UserProfile;
  onLogout: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

const ANALYTICS_ITEMS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'sales', label: 'Sales Intelligence', icon: BarChart2 },
  { id: 'goals', label: 'Objetivos & Varianza', icon: Target },
  { id: 'coverage', label: 'Cobertura', icon: Users },
  { id: 'rankings', label: 'Rankings & Pareto', icon: Award },
  { id: 'history', label: 'Historial', icon: CalendarDays }
];

const ADMIN_ITEMS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'import', label: 'Data Management', icon: FileSpreadsheet },
  { id: 'users', label: 'Usuarios y Roles', icon: UserCheck },
  { id: 'audit', label: 'Auditoría', icon: History },
  { id: 'supabase', label: 'Base de Datos / SQL', icon: Database }
];

function getUserInitials(name?: string, email?: string): string {
  const source = (name || email || 'US').trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onLogout,
  isOpenMobile,
  onCloseMobile,
  isCollapsed,
  onToggleCollapse
}) => {
  const isAdmin = currentUser.role === 'admin';
  const initials = getUserInitials(currentUser.full_name, currentUser.email);
  const displayName = currentUser.full_name || currentUser.email.split('@')[0];

  const renderNavItem = (item: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;

    return (
      <button
        key={item.id}
        onClick={() => {
          setActiveTab(item.id);
          onCloseMobile();
        }}
        title={isCollapsed ? item.label : undefined}
        className={`group relative flex h-9 w-full items-center overflow-hidden rounded-[6px] text-[13px] transition-colors cursor-pointer ${
          isCollapsed ? 'justify-center px-0' : 'gap-2.5 px-2.5'
        } ${
          isActive
            ? 'bg-[rgba(59,130,246,0.16)] text-[#FFFFFF] font-semibold'
            : 'text-[#CBD5E1] hover:bg-white/[0.06] hover:text-[#F8FAFC] font-medium'
        }`}
      >
        {isActive && (
          <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#3B82F6]" />
        )}
        <Icon
          className={`h-4 w-4 shrink-0 transition-colors ${
            isActive ? 'text-[#FFFFFF]' : 'text-[#94A3B8] group-hover:text-[#F8FAFC]'
          }`}
        />
        {!isCollapsed && <span className="truncate">{item.label}</span>}
      </button>
    );
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-40 bg-[#0F172A]/50 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex flex-col border-r border-[#0F172A] bg-[#1E293B] text-[#F8FAFC] transition-[width,transform] duration-200 lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'w-[224px] lg:w-16' : 'w-[224px]'}`}
      >
        {/* Top Brand & Collapse Row (48px aligned with Topbar) */}
        <div
          className={`flex h-12 shrink-0 items-center border-b border-white/[0.08] bg-[#1E293B] ${
            isCollapsed ? 'justify-between px-3 lg:justify-center lg:px-2' : 'justify-between px-3'
          }`}
        >
          <div className={`flex items-center gap-2.5 min-w-0 ${isCollapsed ? 'lg:hidden' : ''}`}>
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#2563EB] text-[#FFFFFF]">
              <Activity className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-[13px] font-semibold tracking-tight leading-tight text-[#F8FAFC]">
                Analytics Studio
              </div>
              <div className="truncate text-[10px] font-medium leading-tight text-[#94A3B8]">
                Commercial Intelligence
              </div>
            </div>
          </div>

          {/* Desktop Collapse / Expand Toggle */}
          <button
            onClick={onToggleCollapse}
            className="hidden lg:inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#94A3B8] hover:bg-white/[0.06] hover:text-[#F8FAFC] transition-colors cursor-pointer"
            title={isCollapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>

          {/* Mobile Close Button */}
          <button
            onClick={onCloseMobile}
            className="inline-flex lg:hidden h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#94A3B8] hover:bg-white/[0.06] hover:text-[#F8FAFC] transition-colors"
            aria-label="Cerrar menú"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <div className="sidebar-scroll flex-1 overflow-y-auto bg-[#1E293B] px-2.5 py-3 space-y-4">
          {/* ANALÍTICA */}
          <div>
            {!isCollapsed && (
              <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                Analítica
              </div>
            )}
            <nav className="space-y-0.5">{ANALYTICS_ITEMS.map(renderNavItem)}</nav>
          </div>

          {/* ADMINISTRACIÓN (Admin only) */}
          {isAdmin && (
            <div className="border-t border-white/[0.08] pt-3">
              {!isCollapsed && (
                <div className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                  Administración
                </div>
              )}
              <nav className="space-y-0.5">{ADMIN_ITEMS.map(renderNavItem)}</nav>
            </div>
          )}
        </div>

        {/* Compact 1-Row User Footer (Sole Logout Control) */}
        <div className="shrink-0 border-t border-white/[0.08] bg-[#172033] p-2.5">
          {isCollapsed ? (
            <div className="hidden lg:flex flex-col items-center gap-1.5">
              <div
                title={`${displayName} · ${isAdmin ? 'Administrador' : 'Comercial'}`}
                className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-white/[0.1] bg-[#273449] text-[11px] font-semibold text-[#F8FAFC]"
              >
                {initials}
              </div>
              <button
                onClick={onLogout}
                title="Salir"
                aria-label="Salir"
                className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#94A3B8] hover:bg-white/[0.08] hover:text-[#F8FAFC] transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : null}

          <div className={`${isCollapsed ? 'flex lg:hidden' : 'flex'} items-center justify-between gap-2 rounded-[6px] px-1 py-0.5`}>
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-white/[0.1] bg-[#273449] text-[11px] font-semibold text-[#F8FAFC]">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[#F8FAFC] leading-tight">
                  {displayName}
                </div>
                <div className="truncate text-[10px] font-medium text-[#94A3B8] leading-tight">
                  {isAdmin ? 'Administrador' : 'Comercial'}
                </div>
              </div>
            </div>

            <button
              onClick={onLogout}
              title="Salir"
              aria-label="Salir"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#94A3B8] hover:bg-white/[0.08] hover:text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

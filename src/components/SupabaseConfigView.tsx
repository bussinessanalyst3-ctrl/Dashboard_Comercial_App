import React, { useState, useEffect } from 'react';
import {
  getStoredSupabaseConfig,
  saveSupabaseConfig,
  clearSupabaseConfig,
  testSupabaseConnection,
  SupabaseHealthCheck
} from '../services/supabaseClient';
import { SUPABASE_SQL_SCHEMA } from '../services/sqlGenerator';
import {
  seedSupabaseInitialData,
  clearSupabaseTables,
  syncCurrentDatabaseToSupabase,
  pullDatabaseFromSupabase,
  saveDatabase,
  DatabaseState
} from '../services/dbStore';
import {
  Database,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Key,
  Globe,
  GitBranch,
  FileCode,
  UploadCloud,
  Download,
  Trash2,
  RefreshCw
} from 'lucide-react';

interface SupabaseConfigViewProps {
  dbState?: DatabaseState;
  onUpdateDbState?: (newState: DatabaseState) => void;
  onConnectionStatusChange?: (connected: boolean) => void;
}

export const SupabaseConfigView: React.FC<SupabaseConfigViewProps> = ({
  dbState,
  onUpdateDbState,
  onConnectionStatusChange
}) => {
  const [url, setUrl] = useState('');
  const [anonKey, setAnonKey] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isSyncingCurrent, setIsSyncingCurrent] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [isClearingRemote, setIsClearingRemote] = useState(false);
  const [seedResult, setSeedResult] = useState<{ success: boolean; message: string } | null>(null);
  const [health, setHealth] = useState<SupabaseHealthCheck | null>(null);
  const [copiedSql, setCopiedSql] = useState(false);
  const [copiedTruncateSql, setCopiedTruncateSql] = useState(false);
  const [activeGuideTab, setActiveGuideTab] = useState<'sql' | 'supabase' | 'vercel' | 'github'>('sql');

  useEffect(() => {
    const cfg = getStoredSupabaseConfig();
    setUrl(cfg.url);
    setAnonKey(cfg.anonKey);
    if (cfg.url && cfg.anonKey) {
      handleTest(cfg.url, cfg.anonKey);
    }
  }, []);

  const handleSave = () => {
    saveSupabaseConfig(url, anonKey);
    handleTest(url, anonKey);
  };

  const handleClear = () => {
    clearSupabaseConfig();
    setUrl('');
    setAnonKey('');
    setHealth(null);
    onConnectionStatusChange?.(false);
  };

  const handleTest = async (testUrl?: string, testKey?: string) => {
    setIsTesting(true);
    if (testUrl && testKey) {
      saveSupabaseConfig(testUrl, testKey);
    }
    const result = await testSupabaseConnection();
    setHealth(result);
    setIsTesting(false);
    onConnectionStatusChange?.(result.connected);
  };

  const handleSyncCurrentDb = async () => {
    if (!dbState) return;
    setIsSyncingCurrent(true);
    setSeedResult(null);
    const res = await syncCurrentDatabaseToSupabase(dbState);
    setSeedResult(res);
    setIsSyncingCurrent(false);
  };

  const handlePullFromSupabase = async () => {
    setIsPulling(true);
    setSeedResult(null);
    const res = await pullDatabaseFromSupabase();
    if (res.success && res.data && onUpdateDbState && dbState) {
      const newState: DatabaseState = {
        ...dbState,
        ventas: res.data.ventas,
        objetivos: res.data.objetivos,
        cobertura: res.data.cobertura
      };
      onUpdateDbState(newState);
      saveDatabase(newState);
    }
    setSeedResult({
      success: res.success,
      message: res.message
    });
    setIsPulling(false);
  };

  const handleSeed = async () => {
    setIsSeeding(true);
    setSeedResult(null);
    const res = await seedSupabaseInitialData();
    setSeedResult(res);
    setIsSeeding(false);
  };

  const handleClearRemote = async () => {
    if (!confirm('¿Confirma que desea vaciar todas las filas de prueba en las tablas de Supabase (com_ventas, com_objetivos, com_cobertura)?')) {
      return;
    }
    setIsClearingRemote(true);
    setSeedResult(null);
    const res = await clearSupabaseTables();
    setSeedResult(res);
    setIsClearingRemote(false);
  };

  const copySqlToClipboard = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  };

  const copyTruncateSql = () => {
    navigator.clipboard.writeText('TRUNCATE TABLE com_ventas, com_objetivos, com_cobertura, com_import_batches RESTART IDENTITY CASCADE;');
    setCopiedTruncateSql(true);
    setTimeout(() => setCopiedTruncateSql(false), 2500);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* Top Banner */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              <span>Backend de Datos en la Nube</span>
              <span>/</span>
              <span className="text-[#1D4ED8] font-bold">PostgreSQL & RLS</span>
            </div>
            <h2 className="mt-1 text-base font-bold text-[#0F172A]">
              Conexión Supabase PostgreSQL & Despliegue en Producción
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-xs font-semibold ${
                health?.connected
                  ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#15803D]'
                  : 'border-[#E2E8F0] bg-[#F1F5F9] text-[#334155]'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  health?.connected ? 'bg-[#16A34A]' : 'bg-[#64748B]'
                }`}
              />
              {health?.connected ? 'Conectado a Supabase' : 'Modo Persistente Local'}
            </span>
          </div>
        </div>

        {/* Credentials Form */}
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              SUPABASE PROJECT URL
            </label>
            <div className="relative">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
              <input
                type="text"
                placeholder="https://xyzproject.supabase.co"
                value={url}
                onChange={e => setUrl(e.target.value)}
                className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:ring-1 focus:ring-[#1D4ED8] focus:outline-hidden"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#64748B]">
              Project Settings → API → Project URL
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#64748B] mb-1">
              SUPABASE ANON / PUBLIC KEY
            </label>
            <div className="relative">
              <Key className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
              <input
                type="password"
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                value={anonKey}
                onChange={e => setAnonKey(e.target.value)}
                className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:ring-1 focus:ring-[#1D4ED8] focus:outline-hidden"
              />
            </div>
            <p className="mt-1 text-[11px] text-[#64748B]">
              Clave pública (Project Settings → API → anon public)
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0]">
          <div className="text-[11px] text-[#64748B]">
            Configurable vía variables de entorno <code className="font-mono text-[#334155]">VITE_SUPABASE_URL</code> y <code className="font-mono text-[#334155]">VITE_SUPABASE_ANON_KEY</code>.
          </div>

          <div className="flex items-center gap-2">
            {url && (
              <button
                onClick={handleClear}
                className="px-3 py-1.5 text-xs font-medium text-[#64748B] hover:text-[#B91C1C] transition-colors cursor-pointer"
              >
                Desconectar
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={isTesting || !url || !anonKey}
              className={`inline-flex items-center gap-2 rounded-[6px] px-4 py-2 text-xs font-semibold transition-colors ${
                !url || !anonKey
                  ? 'border border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B] cursor-not-allowed'
                  : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] shadow-[0_1px_2px_rgba(15,23,42,0.06)] cursor-pointer'
              }`}
            >
              {isTesting ? (
                <>
                  <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Probando Conexión...
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Guardar y Probar Conexión
                </>
              )}
            </button>
          </div>
        </div>

        {/* Health Test Result */}
        {health && (
          <div
            className={`mt-4 rounded-[8px] border p-4 text-xs ${
              health.connected
                ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                : 'border-[#FDE68A] bg-[#FFFBEB]'
            }`}
          >
            <div
              className={`flex items-center gap-2 font-bold mb-1 ${
                health.connected ? 'text-[#15803D]' : 'text-[#B45309]'
              }`}
            >
              {health.connected ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              {health.connected ? 'Diagnóstico de Conexión: Exitoso' : 'Diagnóstico de Conexión'}
            </div>
            <p className="text-[#334155]">{health.message}</p>

            {health.tablesFound && (
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 pt-2.5 border-t border-[#E2E8F0] text-xs text-[#475569]">
                <div>
                  comercial_ventas:{' '}
                  <strong className={health.tablesFound.ventas ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                    {health.tablesFound.ventas ? '✓ Detectada' : '✗ No existe en Supabase'}
                  </strong>
                </div>
                <div>
                  comercial_objetivos:{' '}
                  <strong className={health.tablesFound.objetivos ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                    {health.tablesFound.objetivos ? '✓ Detectada' : '✗ No existe en Supabase'}
                  </strong>
                </div>
                <div>
                  comercial_cobertura:{' '}
                  <strong className={health.tablesFound.cobertura ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                    {health.tablesFound.cobertura ? '✓ Detectada' : '✗ No existe en Supabase'}
                  </strong>
                </div>
              </div>
            )}

            {/* ACTION BANNER IF TABLES ARE MISSING */}
            {health.connected && (!health.tablesFound?.ventas || !health.tablesFound?.objetivos) && (
              <div className="mt-4 rounded-[8px] border border-[#FDE68A] bg-[#FEF3C7]/60 p-4 text-xs space-y-2.5">
                <div className="flex items-center gap-2 font-bold text-sm text-[#B45309]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>Paso Requerido: Crear las Tablas en Supabase</span>
                </div>
                <p className="text-[#334155] text-xs leading-relaxed">
                  La conexión a Supabase es válida, pero la base de datos PostgreSQL aún no tiene creadas las tablas comerciales (<strong>comercial_ventas</strong>, <strong>comercial_objetivos</strong>, etc.).
                </p>
                <div className="text-[#334155] text-xs space-y-1 bg-[#FFFFFF] p-3 rounded-[6px] border border-[#E2E8F0]">
                  <p><strong className="text-[#0F172A]">Pasos para solucionar en 1 minuto:</strong></p>
                  <p>1. Haga clic en el botón azul abajo para <strong>Copiar el Script SQL</strong>.</p>
                  <p>2. Vaya a su proyecto en <a href="https://supabase.com/dashboard" target="_blank" rel="noopener noreferrer" className="text-[#1D4ED8] underline font-bold">Supabase Dashboard</a> → menú izquierdo <strong>SQL Editor</strong> → <strong>New Query</strong>.</p>
                  <p>3. Pegue el script y haga clic en <strong>Run</strong>.</p>
                  <p>4. Regrese aquí y haga clic en <strong>"Guardar y Probar Conexión"</strong>.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    onClick={copySqlToClipboard}
                    className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
                  >
                    <Copy className="h-4 w-4" />
                    {copiedSql ? '✓ ¡Script SQL Copiado al Portapapeles!' : 'Copiar Script SQL Completo'}
                  </button>
                  <button
                    onClick={() => handleTest()}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    Re-verificar Tablas
                  </button>
                </div>
              </div>
            )}

            {health.connected && (
              <div className="mt-4 pt-3 border-t border-[#E2E8F0] space-y-3">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-xs text-[#475569]">
                      <strong className="text-[#0F172A]">Sincronización Cloud:</strong> Respalde en Supabase sus datos reales o cárguelos hacia el Dashboard en cualquier dispositivo.
                    </div>
                    {dbState && (
                      <span className="text-[11px] text-[#0F766E] font-mono tabular-nums font-medium">
                        Base Local: {dbState.ventas.length} ventas · {dbState.objetivos.length} obj · {dbState.cobertura.length} cob
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Sync Current State to Supabase */}
                    <button
                      onClick={handleSyncCurrentDb}
                      disabled={isSyncingCurrent || isPulling || isClearingRemote || !health.tablesFound?.ventas}
                      className={`shrink-0 inline-flex items-center gap-2 rounded-[6px] px-4 py-2 text-xs font-semibold transition-colors ${
                        !health.tablesFound?.ventas
                          ? 'border border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B] cursor-not-allowed'
                          : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] cursor-pointer shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                      }`}
                      title={!health.tablesFound?.ventas ? 'Primero debe crear las tablas ejecutando el script SQL en Supabase' : 'Sincronizar todos los registros actuales hacia Supabase PostgreSQL'}
                    >
                      {isSyncingCurrent ? (
                        <>
                          <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          Sincronizando a la Nube...
                        </>
                      ) : (
                        <>
                          <UploadCloud className="h-4 w-4" />
                          Sincronizar Base de Datos a Supabase
                        </>
                      )}
                    </button>

                    {/* Pull from Supabase */}
                    <button
                      onClick={handlePullFromSupabase}
                      disabled={isPulling || isSyncingCurrent || isClearingRemote || !health.tablesFound?.ventas}
                      className={`shrink-0 inline-flex items-center gap-2 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold transition-colors ${
                        !health.tablesFound?.ventas
                          ? 'text-[#64748B] opacity-60 cursor-not-allowed'
                          : 'text-[#334155] hover:text-[#0F172A] hover:bg-[#F8FAFC] cursor-pointer'
                      }`}
                      title={!health.tablesFound?.ventas ? 'Primero debe crear las tablas en Supabase' : 'Descargar datos desde Supabase PostgreSQL y restaurarlos en el Dashboard local'}
                    >
                      {isPulling ? (
                        <>
                          <div className="h-3 w-3 animate-spin rounded-full border-2 border-[#1D4ED8] border-t-transparent" />
                          Descargando...
                        </>
                      ) : (
                        <>
                          <Download className="h-3.5 w-3.5 text-[#64748B]" />
                          Descargar Datos desde Supabase
                        </>
                      )}
                    </button>

                    {/* Clear remote tables */}
                    <button
                      onClick={handleClearRemote}
                      disabled={isClearingRemote || isSeeding || isSyncingCurrent || isPulling}
                      className="shrink-0 inline-flex items-center gap-2 rounded-[6px] border border-[#FECACA] bg-[#FEE2E2] px-3.5 py-2 text-xs font-semibold text-[#B91C1C] hover:bg-[#FECACA]/70 transition-colors disabled:opacity-50 cursor-pointer"
                      title="Eliminar todas las filas en las tablas comerciales de Supabase"
                    >
                      {isClearingRemote ? (
                        <>
                          <div className="h-3 w-3 animate-spin rounded-full border-2 border-[#B91C1C] border-t-transparent" />
                          Vaciando tablas...
                        </>
                      ) : (
                        <>
                          <Trash2 className="h-3.5 w-3.5" />
                          Vaciar Tablas Remotas
                        </>
                      )}
                    </button>
                  </div>

                  {/* Secondary Demo Dataset Seed */}
                  <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
                    <span>¿Desea poblar datos de prueba demo en la nube?</span>
                    <button
                      onClick={handleSeed}
                      disabled={isSeeding || isSyncingCurrent || isPulling}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] hover:text-[#1D4ED8] underline cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                      {isSeeding ? 'Poblando demo...' : 'Restaurar Dataset Demo en Supabase'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {seedResult && (
              <div
                className={`mt-3 p-3 rounded-[6px] text-xs font-medium border ${
                  seedResult.success
                    ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#15803D]'
                    : 'border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C]'
                }`}
              >
                {seedResult.message}
              </div>
            )}
          </div>
        )}
      </div>

      {/* GUIDES AND SQL SCRIPT TABS */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="pb-3 border-b border-[#E2E8F0]">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#E2E8F0] rounded-[6px]">
            <button
              onClick={() => setActiveGuideTab('sql')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[5px] transition-all cursor-pointer ${
                activeGuideTab === 'sql'
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <FileCode className="h-3.5 w-3.5 text-[#1D4ED8]" />
              Script SQL Completo (PostgreSQL + RLS)
            </button>
            <button
              onClick={() => setActiveGuideTab('supabase')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[5px] transition-all cursor-pointer ${
                activeGuideTab === 'supabase'
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Database className="h-3.5 w-3.5 text-[#0D9488]" />
              Guía de Configuración en Supabase
            </button>
            <button
              onClick={() => setActiveGuideTab('vercel')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[5px] transition-all cursor-pointer ${
                activeGuideTab === 'vercel'
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Globe className="h-3.5 w-3.5 text-[#475569]" />
              Despliegue en Vercel
            </button>
            <button
              onClick={() => setActiveGuideTab('github')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-[5px] transition-all cursor-pointer ${
                activeGuideTab === 'github'
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <GitBranch className="h-3.5 w-3.5 text-[#475569]" />
              Control con GitHub
            </button>
          </div>
        </div>

        {/* TAB 1: SQL SCHEMA */}
        {activeGuideTab === 'sql' && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F172A]">
                  Script DDL de Tablas, Claves Únicas, RLS y Triggers
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Copie y ejecute este script en el SQL Editor de su proyecto Supabase.
                </p>
              </div>

              <button
                onClick={copySqlToClipboard}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.06)] cursor-pointer"
              >
                <Copy className="h-3.5 w-3.5" />
                {copiedSql ? '¡Copiado!' : 'Copiar Script SQL'}
              </button>
            </div>

            <div className="relative max-h-96 overflow-y-auto rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-[11px] font-mono text-[#0F172A] leading-relaxed">
              <pre>{SUPABASE_SQL_SCHEMA}</pre>
            </div>

            {/* Truncate / Clear Query Box */}
            <div className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] p-3.5 mt-4">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Trash2 className="h-4 w-4 text-[#B91C1C]" />
                  <span className="font-semibold text-xs text-[#0F172A]">
                    Comando SQL para vaciar datos de prueba en Supabase
                  </span>
                </div>
                <button
                  onClick={copyTruncateSql}
                  className="inline-flex items-center gap-1 rounded-[6px] border border-[#FECACA] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer transition-colors"
                >
                  <Copy className="h-3 w-3" />
                  {copiedTruncateSql ? '¡Copiado!' : 'Copiar TRUNCATE'}
                </button>
              </div>
              <p className="text-[11px] text-[#475569] mb-2">
                Si desea vaciar las tablas directamente desde el SQL Editor de Supabase sin eliminar las políticas ni la estructura:
              </p>
              <pre className="text-xs text-[#B91C1C] bg-[#FFFFFF] p-2.5 rounded-[6px] border border-[#FECACA] overflow-x-auto font-mono">
TRUNCATE TABLE com_ventas, com_objetivos, com_cobertura, com_import_batches RESTART IDENTITY CASCADE;
              </pre>
            </div>
          </div>
        )}

        {/* TAB 2: SUPABASE GUIDE */}
        {activeGuideTab === 'supabase' && (
          <div className="mt-4 space-y-3 text-xs text-[#334155] leading-relaxed">
            <div className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <strong className="text-[#0F172A]">1. Crear Proyecto en Supabase:</strong>
              <p className="mt-1 text-[#475569]">
                Ingrese a <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-[#1D4ED8] font-medium hover:underline">supabase.com</a> y cree su proyecto comercial (ej. <em>comercial-prod</em>). Seleccione la región <em>São Paulo (sa-east-1)</em> para optimizar la latencia en Paraguay y Sudamérica.
              </p>
            </div>

            <div className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <strong className="text-[#0F172A]">2. Ejecutar el Script SQL:</strong>
              <p className="mt-1 text-[#475569]">
                En el menú lateral de Supabase, seleccione <strong>SQL Editor</strong> → <strong>New Query</strong>. Pegue el script de la pestaña anterior y ejecútelo con <strong>Run</strong>.
              </p>
            </div>

            <div className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <strong className="text-[#0F172A]">3. Conectar Credenciales:</strong>
              <p className="mt-1 text-[#475569]">
                Copie <code className="font-mono text-[#0F172A] bg-[#FFFFFF] px-1 py-0.5 rounded border border-[#E2E8F0]">Project URL</code> y <code className="font-mono text-[#0F172A] bg-[#FFFFFF] px-1 py-0.5 rounded border border-[#E2E8F0]">Project API Key (anon/public)</code> desde Project Settings → API e ingréselas en el panel superior.
              </p>
            </div>
          </div>
        )}

        {/* TAB 3: VERCEL GUIDE */}
        {activeGuideTab === 'vercel' && (
          <div className="mt-4 space-y-3 text-xs text-[#334155] leading-relaxed">
            <div className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <strong className="text-[#0F172A]">1. Variables de Entorno en Vercel:</strong>
              <div className="mt-2 rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] p-2.5 font-mono text-[#1D4ED8] space-y-1">
                <div>VITE_SUPABASE_URL=https://su-proyecto.supabase.co</div>
                <div>VITE_SUPABASE_ANON_KEY=su_clave_anonima_publica</div>
              </div>
            </div>

            <div className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <strong className="text-[#0F172A]">2. Parámetros de Compilación:</strong>
              <ul className="mt-1 list-disc list-inside text-[#475569]">
                <li>Framework Preset: <strong className="text-[#0F172A]">Vite</strong></li>
                <li>Build Command: <code className="font-mono text-[#0F172A]">npm run build</code></li>
                <li>Output Directory: <code className="font-mono text-[#0F172A]">dist</code></li>
              </ul>
            </div>
          </div>
        )}

        {/* TAB 4: GITHUB GUIDE */}
        {activeGuideTab === 'github' && (
          <div className="mt-4 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs">
            <p className="text-[#475569] font-medium mb-2">Comandos Git para inicializar el repositorio:</p>
            <div className="rounded-[6px] border border-[#E2E8F0] bg-[#FFFFFF] p-3 font-mono text-[#0F172A] space-y-1">
              <div>git init</div>
              <div>git add .</div>
              <div>git commit -m "feat: Commercial Performance Studio con Supabase y Vercel"</div>
              <div>git branch -M main</div>
              <div>git remote add origin https://github.com/SU_USUARIO/dashboard-comercial.git</div>
              <div>git push -u origin main</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

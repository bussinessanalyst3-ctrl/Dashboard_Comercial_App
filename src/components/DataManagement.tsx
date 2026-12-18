import React, { useState } from 'react';
import {
  DatabaseState,
  ImportPreviewSummary,
  ImportOperationType,
  UserRole
} from '../types/commercial';
import {
  parseExcelOrCsvFile,
  generateSampleExcelTemplate,
  formatPeriodDisplay,
  formatGuaranies,
  formatTons,
  formatPercent,
  formatInteger
} from '../services/dataNormalizer';
import {
  executeAppendImport,
  executeReplacePeriodImport,
  resetDatabaseState,
  clearAllCommercialData,
  restoreBaselineObjetivos
} from '../services/dbStore';
import {
  Upload,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  FileText,
  Download,
  Trash2
} from 'lucide-react';

interface DataManagementProps {
  dbState: DatabaseState;
  onUpdateDbState: (newState: DatabaseState) => void;
  userRole: UserRole;
  onSwitchToAudit: () => void;
  onSwitchToDashboard?: (targetPeriod?: string) => void;
}

export const MONTH_OPTIONS = [
  { code: 'ene', name: 'Enero (01)' },
  { code: 'feb', name: 'Febrero (02)' },
  { code: 'mar', name: 'Marzo (03)' },
  { code: 'abr', name: 'Abril (04)' },
  { code: 'may', name: 'Mayo (05)' },
  { code: 'jun', name: 'Junio (06)' },
  { code: 'jul', name: 'Julio (07)' },
  { code: 'ago', name: 'Agosto (08)' },
  { code: 'sept', name: 'Septiembre (09)' },
  { code: 'oct', name: 'Octubre (10)' },
  { code: 'nov', name: 'Noviembre (11)' },
  { code: 'dic', name: 'Diciembre (12)' }
];

export const YEAR_OPTIONS = ['2024', '2025', '2026', '2027', '2028', '2029', '2030'];

export const DataManagement: React.FC<DataManagementProps> = ({
  dbState,
  onUpdateDbState,
  userRole,
  onSwitchToAudit,
  onSwitchToDashboard
}) => {
  const [, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreviewSummary | null>(null);
  const [isParsing, setIsParsing] = useState(false);
  const [operationType, setOperationType] = useState<ImportOperationType>('append');

  // Mandatory Official Period Assignment
  const [selectedMonth, setSelectedMonth] = useState<string>('sept');
  const [selectedYear, setSelectedYear] = useState<string>('2026');

  // Normalized official period key (e.g. "sept-26")
  const officialPeriod = `${selectedMonth}-${selectedYear.slice(-2)}`;

  // Prior data validation against existing database
  const existingVentas = dbState.ventas.filter(v => v.periodo_mes === officialPeriod).length;
  const existingObjetivos = dbState.objetivos.filter(o => o.periodo_mes === officialPeriod).length;
  const existingCobertura = dbState.cobertura.filter(c => c.periodo_mes === officialPeriod).length;
  const hasExistingData = existingVentas > 0 || existingObjetivos > 0 || existingCobertura > 0;

  const periodMismatchWarning = Boolean(
    preview &&
    preview.periodos.length > 0 &&
    !preview.periodos.includes(officialPeriod)
  );

  // Replace mode selections (automatically synchronized when preview updates)
  const [sourcesToReplace, setSourcesToReplace] = useState<{
    ventas: boolean;
    objetivos: boolean;
    cobertura: boolean;
  }>({
    ventas: true,
    objetivos: true,
    cobertura: true
  });

  // When preview loads, automatically select only sources with incoming data > 0
  React.useEffect(() => {
    if (preview) {
      setSourcesToReplace({
        ventas: preview.ventasCount > 0,
        objetivos: preview.objetivosCount > 0,
        cobertura: preview.coberturaCount > 0
      });
    }
  }, [preview]);

  // Modal / Confirm state
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showClearConfirmModal, setShowClearConfirmModal] = useState(false);
  const [clearSupabaseToo, setClearSupabaseToo] = useState(true);
  const [isClearing, setIsClearing] = useState(false);
  const [executionResult, setExecutionResult] = useState<{
    success: boolean;
    message: string;
    stats?: Record<string, number>;
    targetPeriod?: string;
  } | null>(null);

  const isAdmin = userRole === 'admin';

  // Restore baseline objectives for the current period
  const handleRestoreObjetivos = () => {
    if (!isAdmin) return;
    try {
      const { updatedState, restoredCount } = restoreBaselineObjetivos(dbState, officialPeriod);
      onUpdateDbState(updatedState);
      setExecutionResult({
        success: true,
        message: `Se restauraron exitosamente ${restoredCount} presupuestos/objetivos oficiales para el período ${formatPeriodDisplay(officialPeriod)} (${officialPeriod}). Los indicadores de cumplimiento de cuota ya se encuentran actualizados en el Dashboard.`,
        targetPeriod: officialPeriod
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setExecutionResult({
        success: false,
        message: `Error al restaurar presupuestos: ${msg}`
      });
    }
  };

  // Synchronize detected period when parsing file
  const syncDetectedPeriod = (periodos: string[]) => {
    if (periodos.length > 0) {
      const detected = periodos[0];
      const [mCode, yCode] = detected.split('-');
      if (mCode && MONTH_OPTIONS.some(m => m.code === mCode)) {
        setSelectedMonth(mCode);
      }
      if (yCode) {
        const fullY = yCode.length === 2 ? `20${yCode}` : yCode;
        if (YEAR_OPTIONS.includes(fullY)) {
          setSelectedYear(fullY);
        }
      }
    }
  };

  // Handle file selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setIsParsing(true);
    setExecutionResult(null);

    try {
      const parsedPreview = await parseExcelOrCsvFile(file, dbState);
      setPreview(parsedPreview);
      syncDetectedPeriod(parsedPreview.periodos);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setExecutionResult({
        success: false,
        message: `Error al leer el archivo Excel/CSV: ${msg}`
      });
    } finally {
      setIsParsing(false);
    }
  };

  // Quick load of the built-in sep_26_normalizada file
  const handleLoadBuiltinCsv = async () => {
    setIsParsing(true);
    setExecutionResult(null);
    try {
      const resp = await fetch('/assets/aistudio/sep_26_normalizada_1a11da56.csv');
      const blob = await resp.blob();
      const file = new File([blob], 'sep_26_normalizada.csv', { type: 'text/csv' });
      setSelectedFile(file);
      const parsedPreview = await parseExcelOrCsvFile(file, dbState);
      setPreview(parsedPreview);
      syncDetectedPeriod(parsedPreview.periodos);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setExecutionResult({
        success: false,
        message: `No se pudo leer el archivo integrado: ${msg}`
      });
    } finally {
      setIsParsing(false);
    }
  };

  // Perform Commit
  const handleExecuteImport = () => {
    if (!preview || !isAdmin) return;

    setShowConfirmModal(false);

    try {
      if (operationType === 'append') {
        const result = executeAppendImport(
          dbState,
          {
            filename: preview.filename,
            periodos: [officialPeriod],
            officialPeriod: officialPeriod
          },
          preview.objetivosData,
          preview.ventasData,
          preview.coberturaData
        );

        onUpdateDbState(result.updatedState);
        setExecutionResult({
          success: true,
          message: `Importación incremental ejecutada con éxito para el período oficial ${formatPeriodDisplay(officialPeriod)} (${officialPeriod}). Registros persistidos localmente y sincronizados automáticamente en Supabase PostgreSQL.`,
          stats: result.stats,
          targetPeriod: officialPeriod
        });
      } else {
        // Replace mode
        const fuentesArr: ('objetivos' | 'ventas' | 'cobertura')[] = [];
        if (sourcesToReplace.ventas) fuentesArr.push('ventas');
        if (sourcesToReplace.objetivos) fuentesArr.push('objetivos');
        if (sourcesToReplace.cobertura) fuentesArr.push('cobertura');

        const result = executeReplacePeriodImport(
          dbState,
          officialPeriod,
          fuentesArr,
          preview.filename,
          preview.objetivosData,
          preview.ventasData,
          preview.coberturaData
        );

        onUpdateDbState(result.updatedState);
        setExecutionResult({
          success: true,
          message: `Reemplazo atómico completado para el período oficial ${formatPeriodDisplay(officialPeriod)} (${officialPeriod}). Datos previos eliminados y nuevos registros sincronizados automáticamente en Supabase PostgreSQL.`,
          stats: result.deletedCounts,
          targetPeriod: officialPeriod
        });
      }

      // Reset file selection
      setSelectedFile(null);
      setPreview(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setExecutionResult({
        success: false,
        message: `Fallo durante la ejecución atómica: ${msg}. La transacción fue revertida.`
      });
    }
  };

  const handleConfirmClearAll = async () => {
    setIsClearing(true);
    try {
      const res = await clearAllCommercialData(dbState.currentUser, clearSupabaseToo);
      onUpdateDbState(res.clearedState);
      setExecutionResult({
        success: true,
        message: res.message
      });
      setShowClearConfirmModal(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setExecutionResult({
        success: false,
        message: `Error al vaciar los datos: ${msg}`
      });
    } finally {
      setIsClearing(false);
    }
  };

  const handleResetData = () => {
    if (!confirm('¿Confirma que desea restablecer la base de datos comercial al estado inicial de fábrica (sept-26 + histórico)?')) {
      return;
    }
    const fresh = resetDatabaseState(dbState.currentUser);
    onUpdateDbState(fresh);
    setExecutionResult({
      success: true,
      message: 'Base de datos comercial restablecida con éxito al estado inicial verificado.'
    });
  };

  return (
    <div className="space-y-4 text-xs">
      {/* RBAC Notice if Consulta Role */}
      {!isAdmin && (
        <div className="rounded-[8px] border border-[#FDE68A] bg-[#FEF3C7] p-4 text-[#B45309]">
          <div className="flex items-center gap-2 font-bold mb-1">
            <ShieldAlert className="h-4 w-4" />
            Acceso en Modo Consulta (Solo Lectura)
          </div>
          <p className="text-[11px] leading-relaxed text-[#78350F]">
            Su rol actual no posee privilegios de escritura para importar o reemplazar datos comerciales. Puede cambiar su rol a <strong>Administrador</strong> desde el panel lateral izquierdo para probar las operaciones de carga.
          </p>
        </div>
      )}

      {/* Main Container */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              <span>Ingesta de Datos y Gestión de Lotes</span>
              <span>/</span>
              <span className="text-[#1D4ED8] font-bold">Operaciones Atómicas</span>
            </div>
            <h2 className="mt-1 text-base font-bold text-[#0F172A]">
              Gestión de Datos Mensuales & Reemplazo Idempotente
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={generateSampleExcelTemplate}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors cursor-pointer"
              title="Descargar libro Excel con las 3 hojas preformateadas"
            >
              <Download className="h-3.5 w-3.5 text-[#64748B]" />
              Descargar Plantilla Excel (.xlsx)
            </button>

            {isAdmin && (
              <>
                <button
                  onClick={handleRestoreObjetivos}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] transition-colors cursor-pointer"
                  title={`Recargar presupuestos y objetivos oficiales para ${formatPeriodDisplay(officialPeriod)}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Restaurar Presupuestos ({officialPeriod})
                </button>

                <button
                  onClick={() => setShowClearConfirmModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#FECACA] bg-[#FEE2E2] px-3 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FECACA]/70 transition-colors cursor-pointer"
                  title="Eliminar todos los datos de prueba y dejar la base en blanco"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Vaciar Datos de Prueba
                </button>

                <button
                  onClick={handleResetData}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors cursor-pointer"
                  title="Restablecer datos originales de prueba (Demo)"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-[#64748B]" />
                  Restaurar Demo
                </button>
              </>
            )}
          </div>
        </div>

        {/* Upload Zone */}
        <div className="mt-5">
          <div className="flex flex-col items-center justify-center rounded-[8px] border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center hover:border-[#94A3B8] hover:bg-[#F1F5F9]/60 transition-colors">
            <div className="flex h-12 w-12 items-center justify-center rounded-[8px] border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8] mb-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
              <FileSpreadsheet className="h-6 w-6" />
            </div>

            <div className="text-sm font-semibold text-[#0F172A]">
              Seleccione el archivo mensual de objetivos, ventas y cobertura
            </div>
            <p className="mt-1 text-xs text-[#64748B] max-w-md">
              Soporta libros Excel (.xlsx, .xls) con las 3 hojas: <strong className="text-[#334155]">DB_Objetivos</strong>, <strong className="text-[#334155]">DB_Cobertura</strong> y <strong className="text-[#334155]">DB_Ventas</strong>, o archivos CSV normalizados.
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <label className="relative cursor-pointer">
                <input
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileChange}
                  disabled={!isAdmin}
                  className="sr-only"
                />
                <span
                  className={`inline-flex items-center gap-2 rounded-[6px] px-4 py-2 text-xs font-semibold transition-colors ${
                    isAdmin
                      ? 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                      : 'border border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B] cursor-not-allowed'
                  }`}
                >
                  <Upload className="h-4 w-4" />
                  Examinar Archivo Local
                </span>
              </label>

              <button
                onClick={handleLoadBuiltinCsv}
                disabled={!isAdmin}
                className={`inline-flex items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold transition-colors ${
                  isAdmin
                    ? 'text-[#0F172A] hover:bg-[#F8FAFC] hover:border-[#94A3B8] cursor-pointer'
                    : 'text-[#64748B] opacity-60 cursor-not-allowed'
                }`}
              >
                <FileText className="h-4 w-4 text-[#1D4ED8]" />
                Cargar sep_26_normalizada.csv
              </button>
            </div>

            {isParsing && (
              <div className="mt-3 flex items-center gap-2 text-xs text-[#475569]">
                <div className="h-3 w-3 animate-spin rounded-full border-2 border-[#1D4ED8] border-t-transparent" />
                Analizando estructura y normalizando datos con SheetJS...
              </div>
            )}
          </div>
        </div>

        {/* Execution Result Notification */}
        {executionResult && (
          <div
            className={`mt-4 rounded-[8px] border p-4 text-xs ${
              executionResult.success
                ? 'border-[#BBF7D0] bg-[#F0FDF4]'
                : 'border-[#FECACA] bg-[#FEF2F2]'
            }`}
          >
            <div
              className={`flex items-center gap-2 font-bold mb-1 ${
                executionResult.success ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
            >
              {executionResult.success ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              {executionResult.success ? 'Operación Exitosa' : 'Aviso en la Operación'}
            </div>
            <p className="text-[#334155] leading-relaxed">{executionResult.message}</p>
            <div className="mt-2.5 pt-2 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#64748B]">Transacción inmutable registrada en auditoría.</span>
              <div className="flex items-center gap-3">
                {onSwitchToDashboard && executionResult.success && (
                  <button
                    onClick={() => onSwitchToDashboard(executionResult.targetPeriod || officialPeriod)}
                    className="font-semibold underline text-[#1D4ED8] hover:text-[#1E40AF] flex items-center gap-1 cursor-pointer"
                  >
                    Ver en el Dashboard ({formatPeriodDisplay(executionResult.targetPeriod || officialPeriod)}) →
                  </button>
                )}
                <button
                  onClick={onSwitchToAudit}
                  className="font-medium underline text-[#475569] hover:text-[#0F172A] cursor-pointer"
                >
                  Ver Auditoría →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PREVIEW & MODALITY SELECTION */}
        {preview && (
          <div className="mt-6 space-y-5 border-t border-[#E2E8F0] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[#0F172A]">
                Vista Previa de Carga: {preview.filename}
              </h3>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-[6px] border ${
                  preview.isValid
                    ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#15803D]'
                    : 'border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C]'
                }`}
              >
                {preview.isValid ? 'Estructura Validada' : 'Estructura Inválida'}
              </span>
            </div>

            {/* Validation Checklist Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div className="text-[10px] text-[#64748B] uppercase font-semibold tracking-wider">Hojas Detectadas</div>
                <div className="mt-1 text-xs font-semibold text-[#0F172A]">
                  {preview.detectedSheets.length > 0 ? preview.detectedSheets.join(', ') : 'Ninguna'}
                </div>
              </div>

              <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div className="text-[10px] text-[#64748B] uppercase font-semibold tracking-wider">Períodos Identificados</div>
                <div className="mt-1 text-xs font-bold font-mono text-[#1D4ED8]">
                  {preview.periodos.length > 0 ? preview.periodos.join(', ') : 'No detectado'}
                </div>
              </div>

              <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div className="text-[10px] text-[#64748B] uppercase font-semibold tracking-wider">Filas Identificadas</div>
                <div className="mt-1 text-xs text-[#0F172A] font-mono tabular-nums">
                  {preview.ventasCount} ventas · {preview.objetivosCount} obj · {preview.coberturaCount} cob
                </div>
              </div>

              <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <div className="text-[10px] text-[#64748B] uppercase font-semibold tracking-wider">Observaciones</div>
                <div className="mt-1 text-xs font-semibold text-[#0F172A] tabular-nums">
                  {preview.issues.length} notas
                </div>
              </div>
            </div>

            {/* Issues Log */}
            {preview.issues.length > 0 && (
              <div className="rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] p-3 space-y-1 text-xs text-[#B45309]">
                <div className="font-semibold flex items-center gap-1.5 mb-1">
                  <AlertTriangle className="h-4 w-4" />
                  Observaciones de validación:
                </div>
                {preview.issues.map((iss, i) => (
                  <div key={i} className="text-xs text-[#78350F]">
                    · [{iss.hoja}] {iss.fila ? `Fila ${iss.fila}: ` : ''}{iss.mensaje}
                  </div>
                ))}
              </div>
            )}

            {/* SEPARATED TOTALS & RECOGNIZED COLUMNS AUDIT */}
            <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
                <div className="text-[11px] text-[#64748B] uppercase font-bold tracking-wider">
                  Auditoría de Datos Importados por Fuente (Totales Segregados)
                </div>
                <span className="text-[11px] text-[#0F766E] font-semibold">
                  Valores aislados sin mezcla de hechos
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. DB_Objetivos Card */}
                <div className="rounded-[8px] border border-[#E2E8F0] border-t-2 border-t-[#1D4ED8] bg-[#FFFFFF] p-3.5 space-y-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#1D4ED8]">1. DB_Objetivos (Metas)</span>
                    <span className="text-[11px] font-mono tabular-nums text-[#64748B]">{preview.objetivosCount} filas</span>
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    Cols: {preview.recognizedColumns['DB_Objetivos']?.join(', ') || 'Auto-detectadas'}
                  </div>
                  <div className="pt-2 border-t border-[#E2E8F0] space-y-1 text-xs font-mono tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Obj. Toneladas:</span>
                      <span className="font-semibold text-[#0F172A]">{formatTons(preview.totals.objetivoToneladas)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Obj. Facturación:</span>
                      <span className="font-bold text-[#1D4ED8]">{formatGuaranies(preview.totals.objetivoFacturacion)}</span>
                    </div>
                  </div>
                </div>

                {/* 2. DB_Ventas Card */}
                <div className="rounded-[8px] border border-[#E2E8F0] border-t-2 border-t-[#0D9488] bg-[#FFFFFF] p-3.5 space-y-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0F766E]">2. DB_Ventas (Reales)</span>
                    <span className="text-[11px] font-mono tabular-nums text-[#64748B]">{preview.ventasCount} filas</span>
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    Cols: {preview.recognizedColumns['DB_Ventas']?.join(', ') || 'Auto-detectadas'}
                  </div>
                  <div className="pt-2 border-t border-[#E2E8F0] space-y-1 text-xs font-mono tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Ventas Toneladas:</span>
                      <span className="font-semibold text-[#0F172A]">{formatTons(preview.totals.ventasToneladas)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Ventas Facturación:</span>
                      <span className="font-bold text-[#0F766E]">{formatGuaranies(preview.totals.ventasFacturacion)}</span>
                    </div>
                    {preview.totals.cumplimientoFact !== null && (
                      <div className="flex justify-between pt-1 border-t border-[#F1F5F9] text-xs">
                        <span className="text-[#64748B]">Cumpl. Facturación:</span>
                        <span className={`font-bold ${preview.totals.cumplimientoFact >= 100 ? 'text-[#15803D]' : preview.totals.cumplimientoFact >= 85 ? 'text-[#B45309]' : 'text-[#B91C1C]'}`}>
                          {formatPercent(preview.totals.cumplimientoFact)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. DB_Cobertura Card */}
                <div className="rounded-[8px] border border-[#E2E8F0] border-t-2 border-t-[#D97706] bg-[#FFFFFF] p-3.5 space-y-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#B45309]">3. DB_Cobertura (Clientes)</span>
                    <span className="text-[11px] font-mono tabular-nums text-[#64748B]">{preview.coberturaCount} filas</span>
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    Cols: {preview.recognizedColumns['DB_Cobertura']?.join(', ') || 'Auto-detectadas'}
                  </div>
                  <div className="pt-2 border-t border-[#E2E8F0] space-y-1 text-xs font-mono tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Meta Cobertura:</span>
                      <span className="font-semibold text-[#0F172A]">{formatInteger(preview.totals.coberturaPlanificada)} cli</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#64748B]">Clientes Reales:</span>
                      <span className="font-bold text-[#B45309]">{formatInteger(preview.totals.clientesReales)} cli</span>
                    </div>
                    {preview.totals.cumplimientoCob !== null && (
                      <div className="flex justify-between pt-1 border-t border-[#F1F5F9] text-xs">
                        <span className="text-[#64748B]">Cumpl. Cobertura:</span>
                        <span className={`font-bold ${preview.totals.cumplimientoCob >= 100 ? 'text-[#15803D]' : preview.totals.cumplimientoCob >= 85 ? 'text-[#B45309]' : 'text-[#B91C1C]'}`}>
                          {formatPercent(preview.totals.cumplimientoCob)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* OBLIGATORY OFFICIAL PERIOD SELECTOR & CONSISTENCY VALIDATION */}
            <div className="rounded-[8px] border border-[#BFDBFE] bg-[#F8FAFC] p-4 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#E2E8F0] pb-3">
                <div>
                  <div className="text-[11px] text-[#1D4ED8] font-bold uppercase tracking-wider">
                    Paso Obligatorio: Asignación de Período Oficial
                  </div>
                  <h4 className="text-xs font-semibold text-[#0F172A] mt-0.5">
                    Seleccione el Mes y Año que clasificarán los registros de este archivo
                  </h4>
                </div>
                <div className="text-xs font-semibold px-2.5 py-1 rounded-[6px] border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]">
                  Período Oficial: {formatPeriodDisplay(officialPeriod)} ({officialPeriod})
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Mes de Referencia Comercial:
                  </label>
                  <select
                    value={selectedMonth}
                    onChange={e => setSelectedMonth(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:ring-1 focus:ring-[#1D4ED8] focus:outline-hidden cursor-pointer"
                  >
                    {MONTH_OPTIONS.map(m => (
                      <option key={m.code} value={m.code}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#475569] mb-1">
                    Año Calendario:
                  </label>
                  <select
                    value={selectedYear}
                    onChange={e => setSelectedYear(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:ring-1 focus:ring-[#1D4ED8] focus:outline-hidden cursor-pointer"
                  >
                    {YEAR_OPTIONS.map(y => (
                      <option key={y} value={y}>
                        Año {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Warning if internal file dates differ from the assigned period */}
              {periodMismatchWarning && (
                <div className="rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#B45309] flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Advertencia de Asignación Manual Prevaleciente:</span>
                    <p className="text-[11px] mt-0.5 leading-normal text-[#334155]">
                      El archivo contiene referencias a fechas de <strong>{preview.periodos.join(', ')}</strong>. Conforme a las reglas de control, <strong>prevalecerá el período asignado manualmente: {formatPeriodDisplay(officialPeriod)} ({officialPeriod})</strong>, el cual clasificará todos los registros importados en el dashboard y el histórico.
                    </p>
                  </div>
                </div>
              )}

              {/* Status of prior data for this period */}
              {hasExistingData ? (
                <div className="rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
                  <div className="flex items-center gap-2 font-bold mb-1">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Datos Preexistentes Detectados para {formatPeriodDisplay(officialPeriod)}:</span>
                  </div>
                  <p className="text-[#334155] text-[11px] leading-normal tabular-nums">
                    Ya existen registros cargados para este período en la base de datos: <strong>{existingVentas}</strong> ventas, <strong>{existingObjetivos}</strong> objetivos y <strong>{existingCobertura}</strong> registros de cobertura.
                  </p>
                  <div className="mt-2 text-[11px] text-[#B91C1C]">
                    • <strong>Modalidad A</strong>: Actualizará las filas coincidentes sin borrar el resto.<br />
                    • <strong>Modalidad B</strong>: Reemplazará completamente los registros de este período en las fuentes que elija.
                  </div>
                </div>
              ) : (
                <div className="rounded-[6px] border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#15803D] flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>Nuevo período para la serie histórica: No se registran datos previos para {formatPeriodDisplay(officialPeriod)}.</span>
                </div>
              )}

              {/* Status check for objetivos/presupuestos */}
              {preview.objetivosCount > 0 ? (
                <div className="rounded-[6px] border border-[#BBF7D0] bg-[#F0FDF4] p-3 text-xs text-[#15803D] flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" />
                  <div>
                    <span className="font-semibold">Presupuestos y Metas Listos ({preview.objetivosCount} cuotas en el archivo):</span>
                    <p className="text-[#334155] text-[11px] mt-0.5">
                      El archivo incluye correctamente sus presupuestos de facturación y toneladas para {formatPeriodDisplay(officialPeriod)}. Al hacer clic en <strong>«Ejecutar Importación Atómica»</strong> abajo, se guardarán en la base de datos y se calcularán los porcentajes de cumplimiento en el Dashboard.
                    </p>
                  </div>
                </div>
              ) : existingObjetivos === 0 ? (
                <div className="rounded-[6px] border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs text-[#B45309] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#B45309]" />
                    <div>
                      <span className="font-semibold">Sin Presupuestos Registrados para {formatPeriodDisplay(officialPeriod)}:</span>
                      <p className="text-[#334155] text-[11px] mt-0.5">
                        El archivo cargado no contiene la hoja o columnas de objetivos/presupuestos, y este período aún no cuenta con cuotas en la base de datos.
                      </p>
                    </div>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={handleRestoreObjetivos}
                      className="shrink-0 px-3 py-1.5 text-xs font-semibold rounded-[6px] border border-[#F59E0B] bg-[#FEF3C7] text-[#B45309] hover:bg-[#FDE68A] transition-colors cursor-pointer"
                    >
                      Cargar Presupuestos Oficiales Base (1.044 registros)
                    </button>
                  )}
                </div>
              ) : null}
            </div>

            {/* MODALITY SELECTION */}
            <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-3">
                Seleccione la Modalidad de Importación:
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Option A: Append */}
                <label
                  className={`flex flex-col justify-between rounded-[8px] border p-4 cursor-pointer transition-all bg-[#FFFFFF] ${
                    operationType === 'append'
                      ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8] shadow-[0_1px_2px_rgba(29,78,216,0.08)]'
                      : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0F172A]">
                        Modalidad A: Inserción / Actualización Incremental
                      </span>
                      <input
                        type="radio"
                        name="opType"
                        checked={operationType === 'append'}
                        onChange={() => setOperationType('append')}
                        className="h-4 w-4 accent-[#1D4ED8]"
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-[#475569] leading-relaxed">
                      Incorpora los registros asignándolos al período <strong className="text-[#0F172A]">{formatPeriodDisplay(officialPeriod)}</strong>. Si ya existen filas con la misma clave única (período + ruta + vendedor + producto), actualiza los valores sin replicar registros. Mantiene intactos todos los demás meses.
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-semibold text-[#15803D]">
                    ✓ Idempotente y seguro para cargas acumulativas
                  </div>
                </label>

                {/* Option B: Replace */}
                <label
                  className={`flex flex-col justify-between rounded-[8px] border p-4 cursor-pointer transition-all bg-[#FFFFFF] ${
                    operationType === 'replace'
                      ? 'border-[#DC2626] ring-1 ring-[#DC2626] shadow-[0_1px_2px_rgba(220,38,38,0.08)]'
                      : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#0F172A]">
                        Modalidad B: Reemplazo Atómico del Período
                      </span>
                      <input
                        type="radio"
                        name="opType"
                        checked={operationType === 'replace'}
                        onChange={() => setOperationType('replace')}
                        className="h-4 w-4 accent-[#DC2626]"
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-[#475569] leading-relaxed">
                      Elimina previamente y de forma atómica los datos preexistentes del período <strong className="text-[#0F172A]">{formatPeriodDisplay(officialPeriod)}</strong> en las fuentes seleccionadas, e inserta las nuevas filas. Todos los demás meses permanecen completamente inalterados.
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-semibold text-[#B91C1C]">
                    ⚠ Requiere confirmación explícita antes de ejecutar
                  </div>
                </label>
              </div>

              {/* Replace Mode Extra Options */}
              {operationType === 'replace' && (
                <div className="mt-4 rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3.5 space-y-3">
                  <div className="text-xs font-bold text-[#B91C1C]">
                    Configuración del Reemplazo Atómico para: {formatPeriodDisplay(officialPeriod)} ({officialPeriod})
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#475569] mb-1.5">
                      Fuentes a reemplazar en {formatPeriodDisplay(officialPeriod)}:
                    </label>
                    <div className="flex flex-wrap items-center gap-4 text-xs text-[#0F172A] tabular-nums">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sourcesToReplace.ventas}
                          onChange={e =>
                            setSourcesToReplace({ ...sourcesToReplace, ventas: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#1D4ED8]"
                        />
                        <span>Ventas ({preview.ventasCount} filas nuevas)</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sourcesToReplace.objetivos}
                          onChange={e =>
                            setSourcesToReplace({
                              ...sourcesToReplace,
                              objetivos: e.target.checked
                            })
                          }
                          className="h-4 w-4 accent-[#1D4ED8]"
                        />
                        <span>Objetivos ({preview.objetivosCount} filas nuevas)</span>
                      </label>
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={sourcesToReplace.cobertura}
                          onChange={e =>
                            setSourcesToReplace({
                              ...sourcesToReplace,
                              cobertura: e.target.checked
                            })
                          }
                          className="h-4 w-4 accent-[#1D4ED8]"
                        />
                        <span>Cobertura ({preview.coberturaCount} filas nuevas)</span>
                      </label>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm & Execute Button */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#E2E8F0]">
              <button
                onClick={() => {
                  setSelectedFile(null);
                  setPreview(null);
                }}
                className="px-3.5 py-2 text-xs font-semibold rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                Cancelar
              </button>

              <button
                onClick={() => {
                  if (operationType === 'replace') {
                    setShowConfirmModal(true);
                  } else {
                    handleExecuteImport();
                  }
                }}
                disabled={!isAdmin}
                className={`inline-flex items-center gap-2 rounded-[6px] px-4 py-2 text-xs font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-colors cursor-pointer ${
                  operationType === 'replace'
                    ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                    : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                }`}
              >
                <ArrowRight className="h-4 w-4" />
                {operationType === 'replace'
                  ? 'Confirmar y Reemplazar Período'
                  : 'Ejecutar Importación Atómica'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* CONFIRMATION MODAL FOR REPLACE OPERATION */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-[8px] border border-[#FECACA] bg-[#FFFFFF] p-6 text-xs shadow-xl">
            <div className="flex items-center gap-3 text-[#B91C1C] mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#FECACA] bg-[#FEE2E2]">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F172A]">
                  ¿Confirmar reemplazo de datos comerciales?
                </h3>
                <span className="text-xs font-medium text-[#B91C1C]">
                  Operación destructiva para el período seleccionado
                </span>
              </div>
            </div>

            <p className="text-[#475569] leading-relaxed">
              Está a punto de <strong className="text-[#0F172A]">reemplazar permanentemente</strong> los registros del período{' '}
              <strong className="text-[#0F172A]">{formatPeriodDisplay(officialPeriod)} ({officialPeriod})</strong> en las fuentes seleccionadas:
            </p>

            <ul className="mt-2 space-y-1 text-[#334155] list-disc list-inside tabular-nums">
              {sourcesToReplace.ventas && <li>Se eliminarán las ventas previas de {formatPeriodDisplay(officialPeriod)} y se insertarán {preview?.ventasCount} filas nuevas.</li>}
              {sourcesToReplace.objetivos && <li>Se eliminarán los objetivos previos de {formatPeriodDisplay(officialPeriod)} y se insertarán {preview?.objetivosCount} filas nuevas.</li>}
              {sourcesToReplace.cobertura && <li>Se eliminará la cobertura previa de {formatPeriodDisplay(officialPeriod)} y se insertarán {preview?.coberturaCount} filas nuevas.</li>}
            </ul>

            <div className="mt-3 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-[11px] text-[#475569]">
              ✓ Los demás meses y fuentes no seleccionadas permanecerán intactos en la base de datos.
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="px-3.5 py-1.5 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleExecuteImport}
                className="rounded-[6px] bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.06)] cursor-pointer"
              >
                Sí, Reemplazar Período
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL FOR CLEARING TEST DATA */}
      {showClearConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-[8px] border border-[#FECACA] bg-[#FFFFFF] p-6 text-xs shadow-xl">
            <div className="flex items-center gap-3 text-[#B91C1C] mb-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#FECACA] bg-[#FEE2E2]">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#0F172A]">
                  ¿Eliminar los datos de prueba del Dashboard?
                </h3>
                <span className="text-xs font-medium text-[#B91C1C]">
                  Dejará el sistema en blanco listo para sus datos reales
                </span>
              </div>
            </div>

            <p className="text-[#475569] leading-relaxed tabular-nums">
              Esta acción eliminará todos los registros de prueba cargados actualmente ({dbState.ventas.length} ventas, {dbState.objetivos.length} objetivos, {dbState.cobertura.length} coberturas).
            </p>

            <div className="mt-3 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2">
              <label className="flex items-center gap-2 cursor-pointer text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={clearSupabaseToo}
                  onChange={e => setClearSupabaseToo(e.target.checked)}
                  className="h-4 w-4 accent-[#DC2626]"
                />
                <span className="font-semibold">Eliminar también los registros en Supabase</span>
              </label>
              <p className="text-[11px] text-[#64748B] pl-6">
                Vacía las tablas remotas de Supabase (com_ventas, com_objetivos, com_cobertura) para que queden totalmente limpias y listas para producción.
              </p>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setShowClearConfirmModal(false)}
                disabled={isClearing}
                className="px-3.5 py-1.5 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmClearAll}
                disabled={isClearing}
                className="inline-flex items-center gap-2 rounded-[6px] bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C] transition-colors disabled:opacity-50 shadow-[0_1px_2px_rgba(15,23,42,0.06)] cursor-pointer"
              >
                {isClearing ? (
                  <>
                    <div className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Vaciando base de datos...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    Sí, Vaciar Base de Datos
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

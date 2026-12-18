import React, { useState } from 'react';
import { AuditLog, ImportBatch } from '../types/commercial';
import { CheckCircle2, Search, Download } from 'lucide-react';
import * as XLSX from 'xlsx';

interface AuditLogViewProps {
  batches: ImportBatch[];
  auditLogs: AuditLog[];
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({ batches, auditLogs }) => {
  const [activeTab, setActiveTab] = useState<'audit' | 'batches'>('batches');
  const [search, setSearch] = useState('');

  const filteredBatches = batches.filter(b => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      b.filename.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q) ||
      b.created_by.toLowerCase().includes(q) ||
      b.periodos_detectados.some(p => p.toLowerCase().includes(q))
    );
  });

  const filteredAudit = auditLogs.filter(a => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      a.details.toLowerCase().includes(q) ||
      a.user_email.toLowerCase().includes(q) ||
      a.action.toLowerCase().includes(q)
    );
  });

  const exportAudit = () => {
    const wsBatches = XLSX.utils.json_to_sheet(
      batches.map(b => ({
        'Batch ID': b.id,
        Archivo: b.filename,
        Períodos: b.periodos_detectados.join(', '),
        Operación: b.tipo_operacion,
        'Registros Ventas': b.registros_ventas,
        'Registros Objetivos': b.registros_objetivos,
        'Registros Cobertura': b.registros_cobertura,
        Estado: b.status,
        Usuario: b.created_by,
        Fecha: b.created_at,
        'Duración (ms)': b.duration_ms,
        Notas: b.notas || ''
      }))
    );

    const wsAudit = XLSX.utils.json_to_sheet(
      auditLogs.map(a => ({
        'Audit ID': a.id,
        'Batch ID': a.batch_id || '',
        Acción: a.action,
        Detalle: a.details,
        Usuario: a.user_email,
        Rol: a.user_role,
        Período: a.periodo_afectado || '',
        Fecha: a.created_at
      }))
    );

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, wsBatches, 'Lotes_Importacion');
    XLSX.utils.book_append_sheet(wb, wsAudit, 'Registros_Auditoria');
    XLSX.writeFile(wb, `Auditoria_Comercial_${Date.now()}.xlsx`);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E2E8F0] pb-4">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-semibold text-[#64748B] uppercase tracking-wider">
              <span>TRAZABILIDAD Y GOBERNANZA</span>
              <span>/</span>
              <span className="text-[#1D4ED8] font-bold">BITÁCORA INMUTABLE</span>
            </div>
            <h2 className="mt-1 text-base font-bold text-[#0F172A]">
              Auditoría de Cargas, Lotes & Registro de Modificaciones
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={exportAudit}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[#64748B]" />
              Exportar Auditoría (.xlsx)
            </button>
          </div>
        </div>

        {/* Switcher & Search */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0] rounded-[6px] w-fit">
            <button
              onClick={() => setActiveTab('batches')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-[5px] transition-all cursor-pointer tabular-nums ${
                activeTab === 'batches'
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Lotes de Carga ({batches.length})
            </button>
            <button
              onClick={() => setActiveTab('audit')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-[5px] transition-all cursor-pointer tabular-nums ${
                activeTab === 'audit'
                  ? 'bg-[#FFFFFF] text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Bitácora de Acciones ({auditLogs.length})
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              placeholder="Buscar en auditoría..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="h-9 w-64 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] pl-8 pr-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-hidden focus:ring-1 focus:ring-[#1D4ED8]"
            />
          </div>
        </div>
      </div>

      {/* Table Content */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        {activeTab === 'batches' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-bold text-[#64748B] uppercase tracking-wider">
                  <th className="py-2.5 px-3">Batch ID / Archivo</th>
                  <th className="py-2.5 px-3">Modalidad</th>
                  <th className="py-2.5 px-3">Períodos</th>
                  <th className="py-2.5 px-3 text-right">Filas Procesadas</th>
                  <th className="py-2.5 px-3">Usuario Responsable</th>
                  <th className="py-2.5 px-3">Duración</th>
                  <th className="py-2.5 px-3">Fecha y Hora</th>
                  <th className="py-2.5 px-3 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] bg-[#FFFFFF]">
                {filteredBatches.map(b => (
                  <tr key={b.id} className="hover:bg-[#F8FAFC] text-[#0F172A] transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-[#0F172A]">{b.filename}</div>
                      <div className="text-[10px] text-[#64748B] font-mono">{b.id}</div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-[5px] font-semibold border ${
                          b.tipo_operacion === 'append'
                            ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                            : 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
                        }`}
                      >
                        {b.tipo_operacion.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#0D9488] font-semibold">
                      {b.periodos_detectados.join(', ')}
                    </td>
                    <td className="py-2.5 px-3 text-right text-[11px] font-mono tabular-nums">
                      <div className="font-semibold text-[#0F172A]">{b.registros_ventas} ventas</div>
                      <div className="text-[10px] text-[#64748B]">
                        {b.registros_objetivos} obj · {b.registros_cobertura} cob
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-[#475569]">{b.created_by}</td>
                    <td className="py-2.5 px-3 text-[#64748B] font-mono tabular-nums">{b.duration_ms} ms</td>
                    <td className="py-2.5 px-3 text-[#64748B] text-[11px] font-mono tabular-nums">
                      {new Date(b.created_at).toLocaleString('es-PY')}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#15803D] bg-[#DCFCE7] px-2 py-0.5 rounded-[5px] border border-[#BBF7D0]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Completado
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-bold text-[#64748B] uppercase tracking-wider">
                  <th className="py-2.5 px-3">Fecha y Hora</th>
                  <th className="py-2.5 px-3">Acción</th>
                  <th className="py-2.5 px-3">Detalle de Operación</th>
                  <th className="py-2.5 px-3">Usuario</th>
                  <th className="py-2.5 px-3">Rol</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] bg-[#FFFFFF]">
                {filteredAudit.map(a => (
                  <tr key={a.id} className="hover:bg-[#F8FAFC] text-[#0F172A] transition-colors">
                    <td className="py-2.5 px-3 text-[11px] text-[#64748B] whitespace-nowrap font-mono tabular-nums">
                      {new Date(a.created_at).toLocaleString('es-PY')}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="text-[10px] rounded-[5px] border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 font-semibold text-[#1D4ED8]">
                        {a.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-[#334155] text-[11px] leading-relaxed">
                      {a.details}
                    </td>
                    <td className="py-2.5 px-3 text-[#475569] whitespace-nowrap">{a.user_email}</td>
                    <td className="py-2.5 px-3 uppercase text-[10px]">
                      <span
                        className={`px-2 py-0.5 rounded-[5px] font-semibold border ${
                          a.user_role === 'admin'
                            ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                            : 'border-[#E2E8F0] bg-[#F1F5F9] text-[#334155]'
                        }`}
                      >
                        {a.user_role}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

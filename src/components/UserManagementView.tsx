import React, { useState, useEffect } from 'react';
import { UserProfile, UserRole } from '../types/commercial';
import { listAllUsers, updateUserRole, registerNewUser } from '../services/authService';
import {
  Shield,
  Eye,
  UserPlus,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Search,
  Lock,
  Mail,
  User
} from 'lucide-react';

interface UserManagementViewProps {
  currentUser: UserProfile;
  onAuditAction?: (action: string, details: string) => void;
}

export const UserManagementView: React.FC<UserManagementViewProps> = ({
  currentUser,
  onAuditAction
}) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // New user form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('consulta');
  const [isCreating, setIsCreating] = useState(false);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const data = await listAllUsers(currentUser);
      setUsers(data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setNotification({ type: 'error', message: `Error al obtener usuarios: ${msg}` });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleRoleChange = async (targetUser: UserProfile, nextRole: UserRole) => {
    if (targetUser.id === currentUser.id && nextRole !== 'admin') {
      if (!confirm('Advertencia: Está modificando su propio rol de Administrador. Si continúa, perderá privilegios de administración. ¿Desea proceder?')) {
        return;
      }
    }

    try {
      const res = await updateUserRole(targetUser.id, nextRole, currentUser);
      if (res.success) {
        setNotification({ type: 'success', message: res.message });
        setUsers(prev =>
          prev.map(u => (u.id === targetUser.id ? { ...u, role: nextRole } : u))
        );
        onAuditAction?.(
          'ROLE_CHANGE',
          `El administrador ${currentUser.email} modificó el rol del usuario ${targetUser.email} a: ${nextRole.toUpperCase()}`
        );
      } else {
        setNotification({ type: 'error', message: res.message });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setNotification({ type: 'error', message: `Fallo al actualizar rol: ${msg}` });
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    setNotification(null);

    try {
      const res = await registerNewUser(newEmail, newPassword, newName, newRole, currentUser);
      if (res.success && res.user) {
        setNotification({
          type: 'success',
          message: `Usuario ${res.user.email} creado con éxito con rol ${newRole.toUpperCase()}.`
        });
        setShowAddModal(false);
        setNewEmail('');
        setNewName('');
        setNewPassword('');
        setNewRole('consulta');
        fetchUsers();
        onAuditAction?.(
          'USER_CREATED',
          `El administrador ${currentUser.email} creó la cuenta para ${res.user.email} con rol ${newRole.toUpperCase()}`
        );
      } else {
        setNotification({ type: 'error', message: res.message || 'Error al crear usuario.' });
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setNotification({ type: 'error', message: `Error: ${msg}` });
    } finally {
      setIsCreating(false);
    }
  };

  const filteredUsers = users.filter(u =>
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-4">
      {/* Header Container */}
      <div className="rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-semibold text-[#64748B] uppercase tracking-wider">
              <span>SEGURIDAD & CONTROL DE IDENTIDADES</span>
              <span>/</span>
              <span className="text-[#1D4ED8] font-bold">ADMINISTRACIÓN DE ROLES</span>
            </div>
            <h2 className="mt-1 text-base font-bold text-[#0F172A]">
              Gestión de Usuarios y Asignación de Permisos
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchUsers}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors cursor-pointer"
              title="Refrescar listado"
            >
              <RefreshCw className={`h-3.5 w-3.5 text-[#64748B] ${isLoading ? 'animate-spin' : ''}`} />
              <span>Refrescar</span>
            </button>

            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.06)] cursor-pointer"
            >
              <UserPlus className="h-4 w-4" />
              <span>Registrar Nuevo Usuario</span>
            </button>
          </div>
        </div>

        {/* Notifications */}
        {notification && (
          <div
            className={`mt-4 rounded-[6px] border p-3 flex items-center gap-2 text-xs font-medium ${
              notification.type === 'success'
                ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#15803D]'
                : 'border-[#FECACA] bg-[#FEE2E2] text-[#B91C1C]'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
        )}

        {/* Search bar & Stats */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              placeholder="Buscar por nombre, correo o rol..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-hidden focus:ring-1 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className="text-[11px] text-[#64748B] flex items-center gap-3 tabular-nums">
            <span>
              Total Usuarios:{' '}
              <strong className="text-[#0F172A] font-semibold">{users.length}</strong>
            </span>
            <span className="text-[#CBD5E1]">·</span>
            <span>
              Admins:{' '}
              <strong className="text-[#1D4ED8] font-semibold">
                {users.filter(u => u.role === 'admin').length}
              </strong>
            </span>
            <span className="text-[#CBD5E1]">·</span>
            <span>
              Comercial:{' '}
              <strong className="text-[#0D9488] font-semibold">
                {users.filter(u => u.role === 'consulta').length}
              </strong>
            </span>
          </div>
        </div>

        {/* Users Table */}
        <div className="mt-4 overflow-x-auto rounded-[6px] border border-[#E2E8F0]">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10">
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[10px] font-bold text-[#64748B] uppercase tracking-wider">
                <th className="py-2.5 px-3">Usuario / Nombre</th>
                <th className="py-2.5 px-3">Correo Electrónico</th>
                <th className="py-2.5 px-3">Rol Actual</th>
                <th className="py-2.5 px-3">Permisos Asignados</th>
                <th className="py-2.5 px-3 text-right">Asignar Rol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] bg-[#FFFFFF]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-[#64748B]">
                    No se encontraron usuarios coincidentes con la búsqueda.
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => {
                  const isCurrent = user.id === currentUser.id;
                  const isAdmin = user.role === 'admin';

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-[#F8FAFC] transition-colors"
                    >
                      <td className="py-2.5 px-3 font-semibold text-[#0F172A]">
                        <div className="flex items-center gap-2">
                          <div
                            className={`flex h-6 w-6 items-center justify-center rounded-[5px] border ${
                              isAdmin
                                ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                                : 'bg-[#F0FDFA] text-[#0D9488] border-[#99F6E4]'
                            }`}
                          >
                            {isAdmin ? <Shield className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </div>
                          <span>{user.full_name}</span>
                          {isCurrent && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded font-bold bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                              TÚ
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-[#475569] font-mono text-[11px]">{user.email}</td>

                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[5px] text-[10px] font-semibold uppercase tracking-wider border ${
                            isAdmin
                              ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]'
                              : 'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isAdmin ? 'bg-[#1D4ED8]' : 'bg-[#0D9488]'
                            }`}
                          />
                          {isAdmin ? 'ADMINISTRADOR' : 'EQUIPO COMERCIAL'}
                        </span>
                      </td>

                      <td className="py-2.5 px-3 text-[11px] text-[#475569] leading-relaxed">
                        {isAdmin
                          ? 'Acceso total: Ingesta, SQL, Reemplazos, Usuarios, Auditoría'
                          : 'Solo lectura: Consulta Dashboard, Rankings, Gráficos y Filtros'}
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isAdmin ? (
                            <button
                              onClick={() => handleRoleChange(user, 'consulta')}
                              className="rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-2.5 py-1 text-[11px] font-medium text-[#475569] hover:text-[#0F172A] hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                              title="Cambiar a Equipo Comercial (Consulta)"
                            >
                              Cambiar a Comercial
                            </button>
                          ) : (
                            <button
                              onClick={() => handleRoleChange(user, 'admin')}
                              className="rounded-[6px] border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] transition-colors cursor-pointer"
                              title="Promover a Administrador"
                            >
                              Promover a Admin
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL TO REGISTER NEW USER */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-[#1D4ED8]" />
                <h3 className="text-sm font-bold text-[#0F172A]">
                  Registrar Nuevo Miembro de Equipo
                </h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-[#64748B] hover:text-[#0F172A] cursor-pointer px-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#64748B] mb-1 font-semibold">
                  Nombre Completo
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                  <input
                    type="text"
                    required
                    placeholder="Ej. Rodrigo Mendoza"
                    value={newName}
                    onChange={e => setNewName(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-hidden focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#64748B] mb-1 font-semibold">
                  Correo Electrónico
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                  <input
                    type="email"
                    required
                    placeholder="usuario@empresa.com.py"
                    value={newEmail}
                    onChange={e => setNewEmail(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-hidden focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#64748B] mb-1 font-semibold">
                  Contraseña Temporal
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                  <input
                    type="password"
                    required
                    placeholder="Mínimo 6 caracteres"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-hidden focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#64748B] mb-1 font-semibold">
                  Rol y Nivel de Acceso
                </label>
                <select
                  value={newRole}
                  onChange={e => setNewRole(e.target.value as UserRole)}
                  className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3 text-xs text-[#0F172A] focus:border-[#1D4ED8] focus:outline-hidden focus:ring-1 focus:ring-[#1D4ED8] cursor-pointer"
                >
                  <option value="consulta">Equipo Comercial (Solo Consulta Dashboard)</option>
                  <option value="admin">Administrador (Control Total & Gestión)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  disabled={isCreating}
                  className="rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="rounded-[6px] bg-[#1D4ED8] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.06)] disabled:opacity-50 cursor-pointer"
                >
                  {isCreating ? 'Registrando...' : 'Registrar Usuario'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

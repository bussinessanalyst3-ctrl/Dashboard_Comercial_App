import React, { useState } from 'react';
import { UserProfile } from '../types/commercial';
import { loginWithCredentials, registerNewUser } from '../services/authService';
import {
  Shield,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  Activity,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  BarChart2
} from 'lucide-react';

interface LoginScreenProps {
  onLoginSuccess: (user: UserProfile) => void;
  supabaseConnected: boolean;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  supabaseConnected
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      if (mode === 'login') {
        const res = await loginWithCredentials(email, password);
        if (res.success && res.user) {
          onLoginSuccess(res.user);
        } else {
          setErrorMessage(res.message || 'Error de autenticación. Verifique sus credenciales.');
        }
      } else {
        const res = await registerNewUser(email, password, fullName);
        if (res.success && res.user) {
          setSuccessMessage('Cuenta creada exitosamente. Iniciando sesión...');
          setTimeout(() => {
            onLoginSuccess(res.user!);
          }, 800);
        } else {
          setErrorMessage(res.message || 'Error al registrar usuario.');
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMessage(`Fallo de conexión o autenticación: ${msg}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-[#F4F6F9] text-[#0F172A] flex flex-col justify-between selection:bg-[#1D4ED8] selection:text-white">
      {/* Top Bar */}
      <header className="border-b border-[#E2E8F0] bg-[#FFFFFF] px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-semibold tracking-tight text-[#0F172A]">
              Analytics Studio
            </div>
            <div className="text-[11px] text-[#64748B]">
              Control de Gestión & Inteligencia Comercial
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 text-[11px] font-medium ${
              supabaseConnected
                ? 'border-[#BBF7D0] bg-[#DCFCE7] text-[#15803D]'
                : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                supabaseConnected ? 'bg-[#16A34A]' : 'bg-[#64748B]'
              }`}
            />
            {supabaseConnected ? 'Supabase Sync Activo' : 'Autenticación Local Activa'}
          </span>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-[8px] border border-[#E2E8F0] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
          {/* Left Context Information (5 cols) */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#E2E8F0] bg-[#F8FAFC] p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center gap-2 text-[11px] text-[#1D4ED8] font-semibold uppercase tracking-wider">
                <span>Control de Acceso Corporativo</span>
              </div>
              <h1 className="mt-2 text-lg sm:text-xl font-semibold text-[#0F172A] tracking-tight leading-tight">
                Plataforma Analítica Comercial
              </h1>
              <p className="mt-2 text-xs text-[#475569] leading-relaxed">
                Acceso corporativo protegido. El sistema valida la identidad de cada usuario y asigna automáticamente los permisos correspondientes desde el servidor.
              </p>

              {/* Roles Description Cards */}
              <div className="mt-6 space-y-3">
                <div className="rounded-[8px] border border-[#E2E8F0] border-l-[3px] border-l-[#1D4ED8] bg-[#FFFFFF] p-3.5 text-xs shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center gap-2 text-[#1D4ED8] font-semibold mb-1">
                    <Shield className="h-4 w-4" />
                    <span>Perfil Administrador</span>
                  </div>
                  <p className="text-[11px] text-[#475569] leading-relaxed">
                    Acceso total a todos los módulos: ingesta y reemplazo atómico de datos, gestión de usuarios, auditoría completa y base de datos.
                  </p>
                </div>

                <div className="rounded-[8px] border border-[#E2E8F0] border-l-[3px] border-l-[#0D9488] bg-[#FFFFFF] p-3.5 text-xs shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
                  <div className="flex items-center gap-2 text-[#0D9488] font-semibold mb-1">
                    <BarChart2 className="h-4 w-4" />
                    <span>Perfil Equipo Comercial</span>
                  </div>
                  <p className="text-[11px] text-[#475569] leading-relaxed">
                    Acceso analítico y de consulta: indicadores ejecutivos, ventas, cobertura, metas, rankings y filtros multidimensionales.
                  </p>
                </div>
              </div>
            </div>

            {/* Security Architecture Notice */}
            <div className="border-t border-[#E2E8F0] pt-4">
              <div className="flex items-center gap-1.5 text-[11px] text-[#475569] uppercase tracking-wider mb-1">
                <Lock className="h-3.5 w-3.5 text-[#1D4ED8]" />
                <span className="font-semibold text-[#0F172A]">Seguridad & Autorización</span>
              </div>
              <p className="text-[11px] text-[#64748B] leading-relaxed">
                Los privilegios administrativos son asignados de forma centralizada. El acceso a módulos de configuración está restringido exclusivamente a cuentas previamente autorizadas.
              </p>
            </div>
          </div>

          {/* Right Login / Register Form (7 cols) */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center bg-[#FFFFFF]">
            {/* Mode Switcher */}
            <div className="flex border-b border-[#E2E8F0] mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className={`flex-1 pb-3 text-xs font-semibold transition-colors border-b-2 cursor-pointer ${
                  mode === 'login'
                    ? 'border-[#1D4ED8] text-[#1D4ED8]'
                    : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                className={`flex-1 pb-3 text-xs font-semibold transition-colors border-b-2 cursor-pointer ${
                  mode === 'register'
                    ? 'border-[#1D4ED8] text-[#1D4ED8]'
                    : 'border-transparent text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                Registrar Usuario
              </button>
            </div>

            {/* Notification Feedback */}
            {errorMessage && (
              <div className="mb-4 rounded-[6px] border border-[#FECACA] bg-[#FEE2E2] p-3 text-xs font-medium text-[#B91C1C] flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {successMessage && (
              <div className="mb-4 rounded-[6px] border border-[#BBF7D0] bg-[#DCFCE7] p-3 text-xs font-medium text-[#15803D] flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              {mode === 'register' && (
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-[#475569] mb-1.5 font-semibold">
                    Nombre Completo
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                    <input
                      type="text"
                      required
                      placeholder="Nombre y Apellido"
                      value={fullName}
                      onChange={e => setFullName(e.target.value)}
                      className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-hidden focus:ring-1 focus:ring-[#1D4ED8]"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#475569] mb-1.5 font-semibold">
                  Correo Electrónico
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                  <input
                    type="email"
                    required
                    placeholder="correo@empresa.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] pl-9 pr-3 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-hidden focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#475569] mb-1.5 font-semibold">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[#CBD5E1] bg-[#FFFFFF] pl-9 pr-10 text-xs text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-hidden focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === 'register' && (
                <div className="rounded-[6px] border border-[#DBEAFE] bg-[#EFF6FF] p-2.5 text-[11px] text-[#334155]">
                  <span className="text-[#1D4ED8] font-semibold">Asignación automática:</span> Las nuevas cuentas se crean con perfil de <span className="text-[#0F172A] font-semibold">Equipo Comercial</span>. Permisos administrativos deben ser asignados por un Administrador desde el panel de control.
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#1D4ED8] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1E40AF] transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.08)] disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>Verificando Credenciales...</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Acceder al Sistema' : 'Registrar Cuenta'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-[#E2E8F0] text-[11px] text-[#64748B] flex items-center justify-between">
              <span>Sesiones seguras y encriptadas</span>
              <span className="font-mono text-[#64748B]">Enterprise BI</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#E2E8F0] bg-[#FFFFFF] px-6 py-3 text-[11px] text-[#64748B] flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>© 2026 Analytics Studio. Sistema confidencial de uso interno corporativo.</span>
        <span>Asunción, Paraguay</span>
      </footer>
    </div>
  );
};

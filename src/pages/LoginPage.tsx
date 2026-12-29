import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { DEMO_ADMIN_EMAIL, DEMO_ADMIN_PASS, useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

export function LoginPage() {
  const { user, loading, isDemoMode, signIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState(isDemoMode ? DEMO_ADMIN_EMAIL : '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      showToast('Completa tu correo y contraseña.', 'error');
      return;
    }

    try {
      setSubmitting(true);
      await signIn(email, password);
      showToast('Sesión iniciada correctamente.', 'success');
      navigate('/admin', { replace: true });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al iniciar sesión.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen navy-poster-bg flex flex-col justify-center items-center px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver a la web pública</span>
        </Link>

        <div className="rounded-3xl bg-white shadow-2xl border border-white/10 overflow-hidden">
          <div className="bg-[#0E1F36] px-7 py-6 text-center border-b-2 border-[#F5C451]">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#F5C451] text-[#0E1F36] flex items-center justify-center shadow-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.22em] text-[#F5C451]">
              Lotería del Niño · CRM Admin
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-white">Acceso Administrativo</h1>
            <p className="mt-1 text-xs text-slate-300">
              Gestiona ventas, asignación de boletos y sorteos oficiales.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-7 space-y-4">
            {isDemoMode && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 space-y-1">
                <p className="font-bold">Modo Demo Local activo (sin credenciales Supabase en .env)</p>
                <p>
                  Usuario: <code className="font-mono font-bold">{DEMO_ADMIN_EMAIL}</code>
                  <br />
                  Clave: <code className="font-mono font-bold">{DEMO_ADMIN_PASS}</code>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEmail(DEMO_ADMIN_EMAIL);
                    setPassword(DEMO_ADMIN_PASS);
                  }}
                  className="mt-1 inline-block font-bold text-[#0E1F36] underline cursor-pointer"
                >
                  Autocompletar credenciales
                </button>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Correo electrónico
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@tudominio.com"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none focus:ring-2 focus:ring-[#0E1F36]/15"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none focus:ring-2 focus:ring-[#0E1F36]/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0E1F36] hover:bg-[#19355c] text-[#F5C451] font-extrabold py-3 text-sm shadow-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verificando acceso...</span>
                </>
              ) : (
                <span>Ingresar al CRM</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

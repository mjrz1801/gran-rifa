import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Database,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  PlusCircle,
  RefreshCw,
  Settings,
  Trash2,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { raffleService } from '../services/raffleService';
import type {
  AdminDashboardData,
  EstadoPago,
  VentaConNumeros,
} from '../types/database';
import { calculateMetrics, formatCurrency, formatTicketNumber } from '../lib/formatters';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Modal } from '../components/common/Modal';
import { MetricsCards } from '../components/admin/MetricsCards';
import { SaleForm } from '../components/admin/SaleForm';
import { SalesTable } from '../components/admin/SalesTable';
import { ReceiptModal } from '../components/admin/ReceiptModal';
import { RaffleConfigModal } from '../components/admin/RaffleConfigModal';
import { LoteriaNinoDraw } from '../components/admin/LoteriaNinoDraw';

type AdminTab = 'dashboard' | 'nueva_venta' | 'sorteo';

const NEXT_STATUS_CYCLE: Record<EstadoPago, EstadoPago> = {
  pagado: 'sin_confirmar',
  sin_confirmar: 'pendiente_pago',
  pendiente_pago: 'pagado',
};

export function AdminDashboardPage() {
  const { user, isDemoMode, signOut } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  const [configOpen, setConfigOpen] = useState(false);
  const [inspectSale, setInspectSale] = useState<VentaConNumeros | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VentaConNumeros | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const loadDashboard = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        const result = await raffleService.getAdminDashboard();
        setData(result);
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Error al cargar el panel administrativo.',
          'error'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    void loadDashboard(false);
  }, [loadDashboard]);

  const activeRifa = data?.activeRifa ?? null;
  const ventas = data?.ventas ?? [];
  const soldNumbers = data?.soldNumbers ?? [];
  const sorteos = data?.sorteos ?? [];

  const metrics = useMemo(
    () => calculateMetrics(activeRifa, ventas, soldNumbers.length),
    [activeRifa, soldNumbers.length, ventas]
  );

  const handleSeedData = async () => {
    try {
      setSeeding(true);
      await raffleService.seedSampleData();
      showToast('Datos de prueba cargados: 1 rifa y 3 ventas iniciales (1 manual, 2 aleatorias).', 'success');
      await loadDashboard(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al cargar datos de prueba.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !activeRifa) return;
    try {
      setDeleting(true);
      const freed = deleteTarget.numeros
        .map((n) => formatTicketNumber(n, activeRifa.total_numeros))
        .join(', ');
      await raffleService.deleteSale(deleteTarget.id);
      showToast(
        `Venta de ${deleteTarget.nombre_comprador} eliminada. Números liberados: ${freed}.`,
        'success'
      );
      setDeleteTarget(null);
      await loadDashboard(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo eliminar la venta.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleCyclePaymentStatus = async (venta: VentaConNumeros) => {
    const nextStatus = NEXT_STATUS_CYCLE[venta.estado_pago] ?? 'pagado';
    try {
      await raffleService.updateSaleStatus(venta.id, nextStatus);
      showToast(`Estado de pago actualizado para ${venta.nombre_comprador}.`, 'success');
      await loadDashboard(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar el estado.', 'error');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    showToast('Sesión cerrada correctamente.', 'info');
  };

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-slate-900 pb-14">
      {/* Cabecera CRM inspirada en la imagen de referencia 2 */}
      <header className="bg-[#0E1F36] text-white border-t-4 border-[#F5C451] shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#F5C451]">
                  {activeRifa?.subtitulo || 'LOTERÍA DEL NIÑO'}
                </span>
                {isDemoMode ? (
                  <span className="rounded-full bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                    MODO DEMO LOCAL
                  </span>
                ) : (
                  <span className="rounded-full bg-emerald-400/20 border border-emerald-300/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                    SUPABASE LIVE
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-0.5">
                CRM · Registro de Compradores
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                {activeRifa
                  ? `${activeRifa.titulo} · ${formatCurrency(activeRifa.precio_boleto, activeRifa.moneda)} por número`
                  : 'Panel administrativo de gestión de rifas'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void loadDashboard(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>

              <button
                type="button"
                onClick={() => setConfigOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-[#F5C451]" />
                <span>Configurar Rifa</span>
              </button>

              <Link
                to="/"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-semibold text-amber-200 transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Web Pública</span>
              </Link>

              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-rose-500/15 hover:bg-rose-500/30 px-3.5 py-2 text-xs font-semibold text-rose-100 transition-colors cursor-pointer"
                title={`Cerrar sesión (${user?.email ?? 'admin'})`}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Salir</span>
              </button>
            </div>
          </div>

          {/* Menú interno de navegación */}
          {activeRifa && (
            <nav className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
              {(
                [
                  { id: 'dashboard', label: 'Panel y Compradores', icon: LayoutDashboard },
                  { id: 'nueva_venta', label: 'Registrar Venta', icon: UserPlus },
                  { id: 'sorteo', label: 'Sorteo Lotería del Niño', icon: Trophy },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#F5C451] text-[#0E1F36] shadow'
                        : 'bg-white/5 text-slate-200 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
              <span className="ml-auto hidden lg:inline text-xs text-slate-400">
                Sesión: <strong className="text-slate-200">{user?.email}</strong>
              </span>
            </nav>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {loading ? (
          <LoadingSpinner label="Cargando datos del CRM..." />
        ) : !activeRifa ? (
          /* Estado Base de Datos Vacía — Botón Cargar Datos de Prueba */
          <div className="rounded-3xl bg-white border border-slate-200 shadow-sm p-10 text-center max-w-xl mx-auto space-y-5">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[#0E1F36] text-[#F5C451] flex items-center justify-center shadow-lg">
              <Database className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-slate-900">
                Tu base de datos está vacía
              </h2>
              <p className="text-sm text-slate-600">
                Comienza creando una rifa desde cero o carga automáticamente una rifa de ejemplo de
                la <strong>Lotería del Niño</strong> con 3 ventas simuladas (1 manual y 2
                aleatorias) para probar el sistema al instante.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void handleSeedData()}
                disabled={seeding}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5C451] hover:bg-amber-300 text-[#0E1F36] font-extrabold px-6 py-3 text-sm shadow-md cursor-pointer disabled:opacity-60"
              >
                {seeding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Database className="w-4 h-4" />
                )}
                <span>Cargar datos de prueba</span>
              </button>
              <button
                type="button"
                onClick={() => setConfigOpen(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0E1F36] hover:bg-[#19355c] text-white font-bold px-6 py-3 text-sm cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Crear Rifa Manualmente</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* 4 Tarjetas de Métricas Financieras y de Inventario */}
            <MetricsCards
              metrics={metrics}
              moneda={activeRifa.moneda}
              totalNumeros={activeRifa.total_numeros}
            />

            {activeTab === 'dashboard' && (
              <div className="space-y-6">
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setActiveTab('nueva_venta')}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#0E1F36] hover:bg-[#19355c] text-[#F5C451] font-extrabold px-5 py-2.5 text-sm shadow cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>+ Nueva Venta</span>
                  </button>
                </div>

                <SalesTable
                  rifa={activeRifa}
                  ventas={ventas}
                  soldCount={soldNumbers.length}
                  onInspectSale={setInspectSale}
                  onDeleteRequest={setDeleteTarget}
                  onCyclePaymentStatus={handleCyclePaymentStatus}
                />
              </div>
            )}

            {activeTab === 'nueva_venta' && (
              <SaleForm
                rifa={activeRifa}
                soldNumbers={soldNumbers}
                onSaleCreated={async () => {
                  await loadDashboard(true);
                  setActiveTab('dashboard');
                }}
              />
            )}

            {activeTab === 'sorteo' && (
              <LoteriaNinoDraw
                rifa={activeRifa}
                ventas={ventas}
                sorteos={sorteos}
                onDrawRecorded={() => loadDashboard(true)}
              />
            )}
          </>
        )}
      </main>

      {/* Modal Configuración de Rifa */}
      <RaffleConfigModal
        open={configOpen}
        rifa={activeRifa}
        onClose={() => setConfigOpen(false)}
        onSaved={() => loadDashboard(true)}
      />

      {/* Modal Comprobante de Venta */}
      {activeRifa && (
        <ReceiptModal
          rifa={activeRifa}
          venta={inspectSale}
          onClose={() => setInspectSale(null)}
        />
      )}

      {/* Modal Confirmación de Eliminación */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Eliminar Venta"
        subtitle="Esta acción liberará inmediatamente los números en la web pública."
      >
        {deleteTarget && activeRifa && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">
              ¿Seguro que deseas eliminar la venta de{' '}
              <strong className="text-slate-900">{deleteTarget.nombre_comprador}</strong> por{' '}
              <strong className="text-slate-900">
                {formatCurrency(deleteTarget.monto_total, activeRifa.moneda)}
              </strong>
              ?
            </p>
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800 space-y-1.5">
              <p className="font-bold">Se liberarán los siguientes números:</p>
              <div className="flex flex-wrap gap-1.5">
                {deleteTarget.numeros.map((n) => (
                  <span
                    key={n}
                    className="rounded bg-white border border-rose-300 px-2 py-0.5 font-bold text-rose-900"
                  >
                    {formatTicketNumber(n, activeRifa.total_numeros)}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-2 text-sm cursor-pointer disabled:opacity-60"
              >
                {deleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Sí, eliminar y liberar</span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

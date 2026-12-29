import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Database,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageCircle,
  PlusCircle,
  RefreshCw,
  Save,
  Settings,
  Trash2,
  Trophy,
  Unlock,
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

  // Configuración rápida de WhatsApp de reservas en BD
  const [whatsappInput, setWhatsappInput] = useState('');
  const [savingWhatsapp, setSavingWhatsapp] = useState(false);

  // Modal de liberar venta pendiente o eliminar venta
  const [deleteTarget, setDeleteTarget] = useState<{
    venta: VentaConNumeros;
    mode: 'release_pending' | 'delete';
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Modal de editar venta (comprador, teléfono opcional, estado, notas)
  const [editTarget, setEditTarget] = useState<VentaConNumeros | null>(null);
  const [editNombre, setEditNombre] = useState('');
  const [editTelefono, setEditTelefono] = useState('');
  const [editEstado, setEditEstado] = useState<EstadoPago>('sin_confirmar');
  const [editNotas, setEditNotas] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [seeding, setSeeding] = useState(false);

  const loadDashboard = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        const result = await raffleService.getAdminDashboard();
        setData(result);
        setWhatsappInput(result.activeRifa?.whatsapp_contacto ?? '');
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

  const handleSaveWhatsApp = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeRifa) return;
    try {
      setSavingWhatsapp(true);
      await raffleService.updateWhatsAppContacto(activeRifa.id, whatsappInput);
      showToast('Número de WhatsApp de reservas actualizado en base de datos.', 'success');
      await loadDashboard(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar el WhatsApp.', 'error');
    } finally {
      setSavingWhatsapp(false);
    }
  };

  const openEditModal = (venta: VentaConNumeros) => {
    setEditTarget(venta);
    setEditNombre(venta.nombre_comprador);
    setEditTelefono(venta.telefono || '');
    setEditEstado(venta.estado_pago);
    setEditNotas(venta.notas || '');
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    try {
      setSavingEdit(true);
      await raffleService.updateSaleDetails(editTarget.id, {
        nombre_comprador: editNombre,
        telefono: editTelefono,
        estado_pago: editEstado,
        notas: editNotas,
      });
      showToast(`Datos actualizados para ${editNombre.trim()}.`, 'success');
      setEditTarget(null);
      await loadDashboard(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar la venta.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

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

  const handleConfirmDeleteOrRelease = async () => {
    if (!deleteTarget || !activeRifa) return;
    try {
      setDeleting(true);
      const { venta, mode } = deleteTarget;
      const freed = venta.numeros
        .map((n) => formatTicketNumber(n, activeRifa.total_numeros))
        .join(', ');
      await raffleService.deleteSale(venta.id);
      showToast(
        mode === 'release_pending'
          ? `Venta pendiente de ${venta.nombre_comprador} liberada. Números disponibles de nuevo: ${freed}.`
          : `Venta de ${venta.nombre_comprador} eliminada. Números liberados: ${freed}.`,
        'success'
      );
      setDeleteTarget(null);
      await loadDashboard(true);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo liberar/eliminar la venta.', 'error');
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
      {/* Cabecera CRM */}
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
                title={`Cerrar sesión (${user?.displayName ?? 'Mauricio Rios (Admin)'})`}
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
              <span className="ml-auto text-xs text-slate-300">
                Sesión:{' '}
                <strong className="text-[#F5C451]">
                  {user?.displayName || 'Mauricio Rios (Admin)'}
                </strong>
              </span>
            </nav>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {loading ? (
          <LoadingSpinner label="Cargando datos del CRM..." />
        ) : !activeRifa ? (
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
              <div className="space-y-5">
                {/* Barra de Configuración Rápida del Número de WhatsApp de Reservas (guardado en BD) */}
                <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <form
                    onSubmit={handleSaveWhatsApp}
                    className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1"
                  >
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <MessageCircle className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                          WhatsApp de Reservas (Web Pública)
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Número al que llegarán las reservas desde el tablero público (guardado en BD).
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-1 max-w-md sm:ml-auto lg:ml-4">
                      <input
                        type="tel"
                        value={whatsappInput}
                        onChange={(e) => setWhatsappInput(e.target.value)}
                        placeholder="+34 674 92 84 20"
                        aria-label="Número de WhatsApp de reservas"
                        className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-[#0E1F36] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E1F36]/15"
                      />
                      <button
                        type="submit"
                        disabled={savingWhatsapp || whatsappInput.trim() === (activeRifa.whatsapp_contacto || '').trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold px-4 py-2 text-xs shadow cursor-pointer shrink-0"
                      >
                        {savingWhatsapp ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                        <span>Guardar</span>
                      </button>
                    </div>
                  </form>

                  <button
                    type="button"
                    onClick={() => setActiveTab('nueva_venta')}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0E1F36] hover:bg-[#19355c] text-[#F5C451] font-extrabold px-5 py-2.5 text-sm shadow cursor-pointer shrink-0"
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
                  onEditSale={openEditModal}
                  onReleasePendingRequest={(venta) =>
                    setDeleteTarget({ venta, mode: 'release_pending' })
                  }
                  onDeleteRequest={(venta) => setDeleteTarget({ venta, mode: 'delete' })}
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

      {/* Modal Editar Comprador / Venta */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => !savingEdit && setEditTarget(null)}
        title="Editar Venta"
        subtitle="Actualiza el nombre del comprador, teléfono opcional, estado de pago o notas."
      >
        {editTarget && (
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Nombre del comprador *
              </label>
              <input
                type="text"
                required
                value={editNombre}
                onChange={(e) => setEditNombre(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Teléfono / WhatsApp (opcional)
              </label>
              <input
                type="tel"
                value={editTelefono}
                onChange={(e) => setEditTelefono(e.target.value)}
                placeholder="Dejar vacío si no se dispone"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Estado de pago
              </label>
              <select
                value={editEstado}
                onChange={(e) => setEditEstado(e.target.value as EstadoPago)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
              >
                <option value="pagado">Pagado</option>
                <option value="sin_confirmar">Sin confirmar</option>
                <option value="pendiente_pago">Pendiente de pago</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Notas internas
              </label>
              <input
                type="text"
                value={editNotas}
                onChange={(e) => setEditNotas(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0E1F36] focus:outline-none"
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200">
              <button
                type="button"
                disabled={savingEdit}
                onClick={() => setEditTarget(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0E1F36] hover:bg-[#19355c] text-[#F5C451] font-bold px-4 py-2 text-sm cursor-pointer disabled:opacity-60"
              >
                {savingEdit ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Guardar Cambios</span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Modal Confirmación de Liberar Venta Pendiente / Eliminar Venta */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title={
          deleteTarget?.mode === 'release_pending'
            ? 'Liberar Venta Pendiente de Confirmación'
            : 'Eliminar Venta'
        }
        subtitle="Esta acción devolverá inmediatamente todos los números al tablero público como disponibles."
      >
        {deleteTarget && activeRifa && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700 leading-relaxed">
              {deleteTarget.mode === 'release_pending' ? (
                <>
                  Esta reserva de{' '}
                  <strong className="text-slate-900">{deleteTarget.venta.nombre_comprador}</strong>{' '}
                  ({formatCurrency(deleteTarget.venta.monto_total, activeRifa.moneda)}) aún está{' '}
                  <strong>pendiente de confirmación / pago</strong>. ¿Deseas liberarla para que sus
                  boletos vuelvan a estar disponibles?
                </>
              ) : (
                <>
                  ¿Seguro que deseas eliminar la venta de{' '}
                  <strong className="text-slate-900">{deleteTarget.venta.nombre_comprador}</strong>{' '}
                  por{' '}
                  <strong className="text-slate-900">
                    {formatCurrency(deleteTarget.venta.monto_total, activeRifa.moneda)}
                  </strong>
                  ?
                </>
              )}
            </p>
            <div
              className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${
                deleteTarget.mode === 'release_pending'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <p className="font-bold">Se liberarán los siguientes números ({deleteTarget.venta.numeros.length}):</p>
              <div className="flex flex-wrap gap-1.5">
                {deleteTarget.venta.numeros.map((n) => (
                  <span
                    key={n}
                    className="rounded bg-white border border-slate-300 px-2 py-0.5 font-bold text-slate-900"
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
                onClick={() => void handleConfirmDeleteOrRelease()}
                className={`inline-flex items-center gap-2 rounded-xl text-white font-bold px-4 py-2 text-sm cursor-pointer disabled:opacity-60 ${
                  deleteTarget.mode === 'release_pending'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {deleting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : deleteTarget.mode === 'release_pending' ? (
                  <Unlock className="w-4 h-4" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>
                  {deleteTarget.mode === 'release_pending'
                    ? 'Sí, liberar boletos'
                    : 'Sí, eliminar y liberar'}
                </span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

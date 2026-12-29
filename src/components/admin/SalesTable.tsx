import { useMemo, useState } from 'react';
import { Eye, MessageCircle, Pencil, Search, Trash2, Unlock, X } from 'lucide-react';
import type { EstadoPago, Rifa, VentaConNumeros } from '../../types/database';
import { formatCurrency, formatSaleDate, formatTicketNumber } from '../../lib/formatters';
import { buildBuyerReceiptWhatsAppUrl, sanitizePhoneForWhatsApp } from '../../lib/whatsapp';
import { StatusBadge } from '../common/StatusBadge';

interface SalesTableProps {
  rifa: Rifa;
  ventas: VentaConNumeros[];
  soldCount: number;
  onInspectSale: (venta: VentaConNumeros) => void;
  onEditSale: (venta: VentaConNumeros) => void;
  onReleasePendingRequest: (venta: VentaConNumeros) => void;
  onDeleteRequest: (venta: VentaConNumeros) => void;
  onCyclePaymentStatus: (venta: VentaConNumeros) => Promise<void>;
}

export function SalesTable({
  rifa,
  ventas,
  soldCount,
  onInspectSale,
  onEditSale,
  onReleasePendingRequest,
  onDeleteRequest,
  onCyclePaymentStatus,
}: SalesTableProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EstadoPago>('all');

  const filteredSales = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ventas.filter((venta) => {
      if (statusFilter !== 'all' && venta.estado_pago !== statusFilter) return false;
      if (!q) return true;
      const inName = venta.nombre_comprador.toLowerCase().includes(q);
      const inPhone = (venta.telefono || '').toLowerCase().includes(q);
      const inNumbers = venta.numeros.some(
        (num) =>
          formatTicketNumber(num, rifa.total_numeros).includes(q) || String(num) === q
      );
      return inName || inPhone || inNumbers;
    });
  }, [query, rifa.total_numeros, statusFilter, ventas]);

  const totalSoldAmount = useMemo(
    () => ventas.reduce((acc, v) => acc + Number(v.monto_total || 0), 0),
    [ventas]
  );
  const availableCount = Math.max(0, rifa.total_numeros - soldCount);

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      {/* Barra de búsqueda y filtros */}
      <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Registro de Compradores</h2>
          <p className="text-xs text-slate-500">
            Haz clic en el estado de pago para alternarlo, o usa <strong>Liberar</strong> en ventas pendientes de confirmación para devolver sus boletos al tablero.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative min-w-[240px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nombre, teléfono o nº..."
              className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-8 py-2 text-sm focus:border-[#0E1F36] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E1F36]/15"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | EstadoPago)}
            aria-label="Filtrar por estado de pago"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[#0E1F36] focus:outline-none"
          >
            <option value="all">Todos los pagos ({ventas.length})</option>
            <option value="pagado">Pagado</option>
            <option value="sin_confirmar">Sin confirmar</option>
            <option value="pendiente_pago">Pendiente de pago</option>
          </select>
        </div>
      </div>

      {/* Tabla de Ventas */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#172B46] text-white text-xs font-bold uppercase tracking-wider">
              <th className="py-3.5 px-4">Fecha</th>
              <th className="py-3.5 px-4">Comprador</th>
              <th className="py-3.5 px-4">Teléfono</th>
              <th className="py-3.5 px-4 text-center">Cant.</th>
              <th className="py-3.5 px-4">Números</th>
              <th className="py-3.5 px-4 text-right">Importe</th>
              <th className="py-3.5 px-4 text-center">Pago</th>
              <th className="py-3.5 px-4 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 text-sm">
            {filteredSales.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-slate-500">
                  {ventas.length === 0
                    ? 'Aún no hay ventas registradas para esta rifa.'
                    : 'No hay compradores que coincidan con tu búsqueda.'}
                </td>
              </tr>
            ) : (
              filteredSales.map((venta, idx) => {
                const hasPhone = Boolean(sanitizePhoneForWhatsApp(venta.telefono || ''));
                const isPending = venta.estado_pago !== 'pagado';
                const waUrl = hasPhone ? buildBuyerReceiptWhatsAppUrl(rifa, venta) : '';

                return (
                  <tr
                    key={venta.id}
                    className={`${
                      idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'
                    } hover:bg-blue-50/40 transition-colors`}
                  >
                    <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-500">
                      {formatSaleDate(venta.created_at)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">{venta.nombre_comprador}</div>
                      <span className="text-[11px] text-slate-400 uppercase tracking-wide">
                        {venta.modo_asignacion === 'aleatorio' ? 'Aleatorio' : 'Manual'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {hasPhone ? (
                        <div className="flex items-center gap-2">
                          <span className="text-slate-700 font-medium text-xs">{venta.telefono}</span>
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Escribir por WhatsApp"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-600 hover:text-white transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      ) : (
                        <span className="text-xs italic text-slate-400">Sin teléfono</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-700">
                      {venta.cantidad_numeros}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {venta.numeros.map((num) => (
                          <span
                            key={num}
                            className="inline-flex items-center justify-center rounded-md bg-slate-100 border border-slate-300 px-2 py-0.5 text-xs font-bold text-slate-800"
                          >
                            {formatTicketNumber(num, rifa.total_numeros)}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-extrabold text-slate-900">
                      {formatCurrency(venta.monto_total, rifa.moneda)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <StatusBadge
                        status={venta.estado_pago}
                        onClick={() => void onCyclePaymentStatus(venta)}
                      />
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {isPending && (
                          <button
                            type="button"
                            onClick={() => onReleasePendingRequest(venta)}
                            title="Liberar venta pendiente y devolver números al tablero"
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-500 hover:text-white px-2.5 py-1.5 text-xs font-bold text-amber-800 transition-colors cursor-pointer"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            <span>Liberar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditSale(venta)}
                          title="Editar comprador o teléfono"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-100 p-1.5 text-slate-700 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectSale(venta)}
                          title="Ver comprobante"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-100 p-1.5 text-slate-700 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRequest(venta)}
                          title="Eliminar venta y liberar números"
                          className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:text-white p-1.5 text-rose-700 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pie oscuro resumen */}
      <div className="bg-[#0E1F36] px-5 py-3.5 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="font-bold text-white">
          Total vendido {formatCurrency(totalSoldAmount, rifa.moneda)}
        </span>
        <span className="font-semibold text-[#F5C451]">
          {availableCount} {availableCount === 1 ? 'número disponible' : 'números disponibles'}
        </span>
      </div>
    </div>
  );
}

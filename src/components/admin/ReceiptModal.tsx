import { Copy, MessageCircle, Printer, Ticket } from 'lucide-react';
import type { Rifa, VentaConNumeros } from '../../types/database';
import {
  formatCurrency,
  formatDrawDateBanner,
  formatSaleDate,
  formatTicketNumber,
} from '../../lib/formatters';
import { buildBuyerReceiptWhatsAppUrl, sanitizePhoneForWhatsApp } from '../../lib/whatsapp';
import { Modal } from '../common/Modal';
import { StatusBadge } from '../common/StatusBadge';
import { useToast } from '../../contexts/ToastContext';

interface ReceiptModalProps {
  rifa: Rifa;
  venta: VentaConNumeros | null;
  onClose: () => void;
}

export function ReceiptModal({ rifa, venta, onClose }: ReceiptModalProps) {
  const { showToast } = useToast();

  if (!venta) return null;

  const formattedNumbers = venta.numeros
    .map((n) => formatTicketNumber(n, rifa.total_numeros))
    .join(', ');
  const hasPhone = Boolean(sanitizePhoneForWhatsApp(venta.telefono || ''));
  const waUrl = hasPhone ? buildBuyerReceiptWhatsAppUrl(rifa, venta) : '';

  const handleCopy = async () => {
    const text = [
      `COMPROBANTE DE RIFA — ${rifa.subtitulo}`,
      `Premio: ${rifa.titulo}`,
      `Sorteo: ${formatDrawDateBanner(rifa.fecha_sorteo)}`,
      `Comprador: ${venta.nombre_comprador} (${venta.telefono})`,
      `Números (${venta.cantidad_numeros}): ${formattedNumbers}`,
      `Importe Total: ${formatCurrency(venta.monto_total, rifa.moneda)}`,
      `Fecha registro: ${formatSaleDate(venta.created_at)}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      showToast('Comprobante copiado al portapapeles.', 'success');
    } catch {
      showToast('No se pudo copiar automáticamente.', 'error');
    }
  };

  return (
    <Modal
      open={Boolean(venta)}
      onClose={onClose}
      title="Comprobante de Participación"
      subtitle={`ID Venta: ${venta.id.slice(0, 8).toUpperCase()}`}
    >
      <div className="space-y-5">
        <div className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-amber-700">
                {rifa.subtitulo}
              </p>
              <h4 className="text-base font-extrabold text-[#0E1F36] mt-0.5">{rifa.titulo}</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Sorteo: {formatDrawDateBanner(rifa.fecha_sorteo)}
              </p>
            </div>
            <StatusBadge status={venta.estado_pago} />
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-slate-500">Comprador</p>
              <p className="font-bold text-slate-900">{venta.nombre_comprador}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Teléfono</p>
              <p className="font-semibold text-slate-800">{venta.telefono || 'No registrado'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Fecha de registro</p>
              <p className="font-medium text-slate-700 text-xs">{formatSaleDate(venta.created_at)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Modo de asignación</p>
              <p className="font-medium text-slate-700 capitalize">{venta.modo_asignacion}</p>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Ticket className="w-3.5 h-3.5" />
              Números asignados ({venta.cantidad_numeros})
            </p>
            <div className="flex flex-wrap gap-2">
              {venta.numeros.map((num) => (
                <span
                  key={num}
                  className="inline-flex h-10 min-w-[44px] items-center justify-center rounded-xl bg-[#0E1F36] text-[#F5C451] font-poster text-lg font-bold px-2.5 shadow-sm"
                >
                  {formatTicketNumber(num, rifa.total_numeros)}
                </span>
              ))}
            </div>
          </div>

          {venta.notas && (
            <div className="text-xs text-slate-600 bg-white rounded-xl border border-slate-200 p-3">
              <strong>Nota:</strong> {venta.notas}
            </div>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-slate-200">
            <span className="text-sm font-semibold text-slate-600">Importe Total</span>
            <span className="text-2xl font-extrabold text-emerald-700">
              {formatCurrency(venta.monto_total, rifa.moneda)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <Copy className="w-4 h-4" />
            <span>Copiar</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir</span>
          </button>
          {hasPhone && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2.5 text-xs font-bold text-white shadow"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Enviar por WhatsApp</span>
            </a>
          )}
        </div>
      </div>
    </Modal>
  );
}

import { MessageCircle, Trash2 } from 'lucide-react';
import type { Rifa } from '../../types/database';
import { formatCurrency, formatTicketNumber } from '../../lib/formatters';
import { buildReservationWhatsAppUrl } from '../../lib/whatsapp';

interface WhatsAppBarProps {
  rifa: Rifa;
  selectedNumbers: number[];
  onClear: () => void;
  onRemoveNumber: (num: number) => void;
}

export function WhatsAppBar({
  rifa,
  selectedNumbers,
  onClear,
  onRemoveNumber,
}: WhatsAppBarProps) {
  if (selectedNumbers.length === 0) return null;

  const sorted = [...selectedNumbers].sort((a, b) => a - b);
  const total = sorted.length * rifa.precio_boleto;
  const whatsappUrl = buildReservationWhatsAppUrl(rifa, sorted);

  return (
    <div className="fixed bottom-4 inset-x-0 z-40 px-4 pointer-events-none">
      <div className="pointer-events-auto max-w-4xl mx-auto rounded-2xl bg-[#0B1E3D]/95 text-white border-2 border-[#F5C451] shadow-2xl backdrop-blur-md p-4 animate-[floatUp_0.25s_ease-out]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300 font-semibold uppercase tracking-wider">
              <span>
                {sorted.length} {sorted.length === 1 ? 'número elegido' : 'números elegidos'}
              </span>
              <span>·</span>
              <span className="text-white font-extrabold text-sm">
                Total: {formatCurrency(total, rifa.moneda)}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-16 overflow-y-auto pr-1">
              {sorted.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => onRemoveNumber(num)}
                  title="Quitar número"
                  className="inline-flex items-center gap-1 rounded-md bg-white/15 hover:bg-rose-500/80 px-2 py-0.5 text-xs font-bold transition-colors cursor-pointer"
                >
                  <span>{formatTicketNumber(num, rifa.total_numeros)}</span>
                  <span className="opacity-70">×</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClear}
              className="rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 p-2.5 text-slate-200 transition-colors cursor-pointer"
              title="Limpiar selección"
              aria-label="Limpiar números seleccionados"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-5 py-3 text-sm shadow-lg transition-all hover:scale-[1.02] flex-1 sm:flex-initial"
            >
              <MessageCircle className="w-5 h-5 fill-current" />
              <span>Reservar por WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

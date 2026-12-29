import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Loader2, Save, Search, Shuffle, Ticket } from 'lucide-react';
import type { EstadoPago, Rifa, VentaConNumeros } from '../../types/database';
import { formatCurrency, formatTicketNumber } from '../../lib/formatters';
import { raffleService } from '../../services/raffleService';
import { useToast } from '../../contexts/ToastContext';
import { Modal } from '../common/Modal';

interface EditSaleModalProps {
  rifa: Rifa;
  venta: VentaConNumeros | null;
  allSoldNumbers: number[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

export function EditSaleModal({
  rifa,
  venta,
  allSoldNumbers,
  onClose,
  onSaved,
}: EditSaleModalProps) {
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [estado, setEstado] = useState<EstadoPago>('sin_confirmar');
  const [notas, setNotas] = useState('');
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [gridFilter, setGridFilter] = useState('');
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    if (!venta) return;
    setNombre(venta.nombre_comprador);
    setTelefono(venta.telefono || '');
    setEstado(venta.estado_pago);
    setNotas(venta.notas || '');
    setSelectedNumbers([...venta.numeros].sort((a, b) => a - b));
    setGridFilter('');
  }, [venta]);

  // Números vendidos a OTROS compradores (bloqueados para no duplicar)
  const otherBuyersSoldSet = useMemo(() => {
    const ownSet = new Set(venta?.numeros ?? []);
    return new Set(allSoldNumbers.filter((n) => !ownSet.has(n)));
  }, [allSoldNumbers, venta]);

  const selectedSet = useMemo(() => new Set(selectedNumbers), [selectedNumbers]);

  const allNumbers = useMemo(
    () => Array.from({ length: rifa.total_numeros }, (_, i) => i),
    [rifa.total_numeros]
  );

  const visibleGridNumbers = useMemo(() => {
    const q = gridFilter.trim();
    if (!q) return allNumbers;
    return allNumbers.filter((n) => formatTicketNumber(n, rifa.total_numeros).includes(q));
  }, [allNumbers, gridFilter, rifa.total_numeros]);

  if (!venta) return null;

  const newTotal = Number((selectedNumbers.length * rifa.precio_boleto).toFixed(2));
  const diffTotal = Number((newTotal - Number(venta.monto_total)).toFixed(2));

  const toggleNumber = (num: number) => {
    if (otherBuyersSoldSet.has(num)) return;
    setSelectedNumbers((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num].sort((a, b) => a - b)
    );
  };

  const addOneRandomNumber = () => {
    const freePool = allNumbers.filter(
      (n) => !otherBuyersSoldSet.has(n) && !selectedSet.has(n)
    );
    if (freePool.length === 0) {
      showToast('No quedan números disponibles para añadir.', 'info');
      return;
    }
    const pick = freePool[Math.floor(Math.random() * freePool.length)];
    setSelectedNumbers((prev) => [...prev, pick].sort((a, b) => a - b));
    showToast(
      `Número ${formatTicketNumber(pick, rifa.total_numeros)} añadido (pulsa Guardar para confirmar).`,
      'info'
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) {
      showToast('El nombre del comprador es obligatorio.', 'error');
      return;
    }
    if (selectedNumbers.length === 0) {
      showToast(
        'La venta debe tener al menos un número. Si quieres liberar todos, usa el botón Liberar.',
        'error'
      );
      return;
    }

    try {
      setSaving(true);
      const res = await raffleService.updateSaleDetails(venta.id, {
        nombre_comprador: nombre,
        telefono,
        numeros: selectedNumbers,
        estado_pago: estado,
        notas,
      });
      const listStr = res.numeros
        .map((n) => formatTicketNumber(n, rifa.total_numeros))
        .join(', ');
      showToast(
        `Venta actualizada para ${nombre.trim()}: ${res.numeros.length} boletos (${listStr}) · Total ${formatCurrency(res.montoTotal, rifa.moneda)}.`,
        'success'
      );
      await onSaved();
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo actualizar la venta.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(venta)}
      onClose={() => !saving && onClose()}
      title="Editar Venta y Números Comprados"
      subtitle="Modifica datos del comprador, agrega nuevos boletos o quita números para liberarlos."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Datos del comprador */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Comprador *
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Teléfono (opcional)
            </label>
            <input
              type="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="Dejar vacío si no hay"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-[#0E1F36] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Estado de pago
            </label>
            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value as EstadoPago)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-[#0E1F36] focus:outline-none"
            >
              <option value="pagado">Pagado</option>
              <option value="sin_confirmar">Sin confirmar</option>
              <option value="pendiente_pago">Pendiente de pago</option>
            </select>
          </div>
        </div>

        {/* Resumen en vivo de Monto y Números Comprados */}
        <div className="rounded-2xl bg-[#0E1F36] text-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Ticket className="w-4 h-4 text-[#F5C451]" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Números comprados ({selectedNumbers.length})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-300">Monto total:</span>
              <span className="text-xl font-extrabold text-[#F5C451]">
                {formatCurrency(newTotal, rifa.moneda)}
              </span>
              {diffTotal !== 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    diffTotal > 0
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                      : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                  }`}
                >
                  {diffTotal > 0 ? '+' : ''}
                  {formatCurrency(diffTotal, rifa.moneda)}
                </span>
              )}
            </div>
          </div>

          {selectedNumbers.length === 0 ? (
            <p className="text-xs text-amber-200">
              Ningún número seleccionado. Selecciona al menos 1 número en la cuadrícula inferior.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {selectedNumbers.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => toggleNumber(num)}
                  title="Haz clic para quitar este número"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F5C451] hover:bg-rose-500 hover:text-white text-[#0E1F36] px-2.5 py-1 text-xs font-extrabold transition-colors cursor-pointer"
                >
                  <span>{formatTicketNumber(num, rifa.total_numeros)}</span>
                  <span>×</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cuadrícula interactiva para agregar o quitar números */}
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-slate-800">
                Agregar o modificar números de este comprador
              </p>
              <p className="text-[11px] text-slate-500">
                Verde = asignado a este comprador · Blanco = libre · Rojo = de otro comprador
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative w-32">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={gridFilter}
                  onChange={(e) => setGridFilter(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Buscar nº..."
                  className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-2 py-1.5 text-xs focus:border-[#0E1F36] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={addOneRandomNumber}
                className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[#0E1F36] px-2.5 py-1.5 text-xs font-bold cursor-pointer shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>+1 Azar</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 max-h-56 overflow-y-auto pr-1">
            {visibleGridNumbers.map((num) => {
              const isOtherSold = otherBuyersSoldSet.has(num);
              const isSelected = selectedSet.has(num);
              const formatted = formatTicketNumber(num, rifa.total_numeros);

              return (
                <button
                  key={num}
                  type="button"
                  disabled={isOtherSold}
                  onClick={() => toggleNumber(num)}
                  title={
                    isOtherSold
                      ? `Número ${formatted} vendido a otro comprador`
                      : isSelected
                        ? `Quitar número ${formatted} de este comprador`
                        : `Agregar número ${formatted} a este comprador`
                  }
                  className={`relative h-9 rounded-lg border text-xs font-bold transition-all ${
                    isOtherSold
                      ? 'bg-rose-50 border-rose-200 text-rose-400 line-through cursor-not-allowed'
                      : isSelected
                        ? 'bg-emerald-600 border-emerald-700 text-white shadow-sm ring-2 ring-amber-300 cursor-pointer'
                        : 'bg-white border-slate-300 text-slate-800 hover:border-emerald-500 hover:bg-emerald-50 cursor-pointer'
                  }`}
                >
                  {formatted}
                  {isSelected && (
                    <Check className="w-2.5 h-2.5 absolute top-0.5 right-0.5 stroke-[3]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notas */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Notas internas
          </label>
          <input
            type="text"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Ej. Pagó por Bizum / Añadió 2 números extra"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0E1F36] focus:outline-none"
          />
        </div>

        {/* Botones */}
        <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-200">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving || selectedNumbers.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0E1F36] hover:bg-[#19355c] text-[#F5C451] font-extrabold px-5 py-2.5 text-sm shadow cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Guardar Cambios ({formatCurrency(newTotal, rifa.moneda)})</span>
          </button>
        </div>
      </form>
    </Modal>
  );
}

import { useMemo, useState, type FormEvent } from 'react';
import { Grid3X3, Shuffle, Check, Loader2, Search, UserPlus, X } from 'lucide-react';
import type { EstadoPago, ModoAsignacion, Rifa } from '../../types/database';
import { formatCurrency, formatTicketNumber } from '../../lib/formatters';
import { raffleService } from '../../services/raffleService';
import { useToast } from '../../contexts/ToastContext';

interface SaleFormProps {
  rifa: Rifa;
  soldNumbers: number[];
  onSaleCreated: () => Promise<void>;
  onCancel?: () => void;
}

export function SaleForm({ rifa, soldNumbers, onSaleCreated, onCancel }: SaleFormProps) {
  const [nombre, setNombre] = useState('');
  const [telefono, setTelefono] = useState('');
  const [estadoPago, setEstadoPago] = useState<EstadoPago>('pagado');
  const [modo, setModo] = useState<ModoAsignacion>('manual');
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [randomQty, setRandomQty] = useState<number>(1);
  const [gridFilter, setGridFilter] = useState('');
  const [notas, setNotas] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();

  const soldSet = useMemo(() => new Set(soldNumbers), [soldNumbers]);
  const selectedSet = useMemo(() => new Set(selectedNumbers), [selectedNumbers]);
  const availableCount = Math.max(0, rifa.total_numeros - soldNumbers.length);

  const allNumbers = useMemo(
    () => Array.from({ length: rifa.total_numeros }, (_, i) => i),
    [rifa.total_numeros]
  );

  const visibleGridNumbers = useMemo(() => {
    const q = gridFilter.trim();
    if (!q) return allNumbers;
    return allNumbers.filter((n) => formatTicketNumber(n, rifa.total_numeros).includes(q));
  }, [allNumbers, gridFilter, rifa.total_numeros]);

  const effectiveQty = modo === 'manual' ? selectedNumbers.length : Math.max(0, randomQty || 0);
  const computedTotal = Number((effectiveQty * rifa.precio_boleto).toFixed(2));

  const toggleNumber = (num: number) => {
    if (soldSet.has(num)) return;
    setSelectedNumbers((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num].sort((a, b) => a - b)
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!nombre.trim()) {
      showToast('Ingresa el nombre completo del comprador.', 'error');
      return;
    }
    if (availableCount === 0) {
      showToast('No quedan números disponibles en esta rifa.', 'error');
      return;
    }

    if (modo === 'manual' && selectedNumbers.length === 0) {
      showToast('Selecciona al menos un número disponible en la cuadrícula.', 'error');
      return;
    }

    if (modo === 'aleatorio') {
      if (!Number.isInteger(randomQty) || randomQty <= 0) {
        showToast('La cantidad de números debe ser mayor que 0.', 'error');
        return;
      }
      if (randomQty > availableCount) {
        showToast(`Solo quedan ${availableCount} números disponibles.`, 'error');
        return;
      }
    }

    try {
      setSubmitting(true);
      const result =
        modo === 'manual'
          ? await raffleService.createManualSale({
              rifa_id: rifa.id,
              nombre_comprador: nombre,
              telefono,
              numeros: selectedNumbers,
              estado_pago: estadoPago,
              notas: notas || undefined,
            })
          : await raffleService.createRandomSale({
              rifa_id: rifa.id,
              nombre_comprador: nombre,
              telefono,
              cantidad: randomQty,
              estado_pago: estadoPago,
              notas: notas || undefined,
            });

      const formattedAssigned = result.numeros
        .map((n) => formatTicketNumber(n, rifa.total_numeros))
        .join(', ');

      showToast(
        `Venta registrada para ${nombre.trim()}. Números asignados: ${formattedAssigned}.`,
        'success'
      );

      // Reset form
      setNombre('');
      setTelefono('');
      setSelectedNumbers([]);
      setRandomQty(1);
      setNotas('');
      setGridFilter('');

      await onSaleCreated();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al registrar la venta.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    setNombre('');
    setTelefono('');
    setSelectedNumbers([]);
    setRandomQty(1);
    setNotas('');
    setGridFilter('');
    onCancel?.();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden"
    >
      <div className="bg-[#0E1F36] px-5 py-4 text-white border-b-2 border-[#F5C451] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5C451] text-[#0E1F36]">
            <UserPlus className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-base font-bold leading-tight">Registrar Nueva Venta</h2>
            <p className="text-xs text-slate-300">
              {availableCount} boletos libres · {formatCurrency(rifa.precio_boleto, rifa.moneda)} c/u
            </p>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {/* Datos del Comprador */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Nombre completo *
            </label>
            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Carlos Mendoza"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none focus:ring-2 focus:ring-[#0E1F36]/15"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Teléfono / WhatsApp (opcional)
            </label>
            <input
              type="tel"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="Opcional (ej. +34 674 92 84 20)"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none focus:ring-2 focus:ring-[#0E1F36]/15"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Estado de pago
            </label>
            <select
              value={estadoPago}
              onChange={(e) => setEstadoPago(e.target.value as EstadoPago)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none focus:ring-2 focus:ring-[#0E1F36]/15"
            >
              <option value="pagado">Pagado</option>
              <option value="sin_confirmar">Sin confirmar</option>
              <option value="pendiente_pago">Pendiente de pago</option>
            </select>
          </div>
        </div>

        {/* Selector de Modo de Asignación */}
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Modo de asignación de números
          </label>
          <div className="grid grid-cols-2 gap-2.5 p-1 rounded-xl bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setModo('manual')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 text-sm font-bold transition-all cursor-pointer ${
                modo === 'manual'
                  ? 'bg-[#0E1F36] text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Grid3X3 className="w-4 h-4" />
              <span>Modo Manual</span>
            </button>
            <button
              type="button"
              onClick={() => setModo('aleatorio')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 text-sm font-bold transition-all cursor-pointer ${
                modo === 'aleatorio'
                  ? 'bg-[#0E1F36] text-white shadow'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Shuffle className="w-4 h-4" />
              <span>Modo Aleatorio</span>
            </button>
          </div>
        </div>

        {/* Panel según modo seleccionado */}
        {modo === 'manual' ? (
          <div className="space-y-3 rounded-2xl bg-slate-50 border border-slate-200 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-600">
                Haz clic en los números libres para asignarlos ({selectedNumbers.length} seleccionados):
              </p>
              <div className="relative w-full sm:w-44">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  value={gridFilter}
                  onChange={(e) => setGridFilter(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Filtrar nº..."
                  className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-2.5 py-1.5 text-xs focus:border-[#0E1F36] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 max-h-64 overflow-y-auto pr-1">
              {visibleGridNumbers.map((num) => {
                const isSold = soldSet.has(num);
                const isSelected = selectedSet.has(num);
                const formatted = formatTicketNumber(num, rifa.total_numeros);

                return (
                  <button
                    key={num}
                    type="button"
                    disabled={isSold}
                    onClick={() => toggleNumber(num)}
                    className={`relative h-9 rounded-lg border text-xs font-bold transition-all ${
                      isSold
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

            {selectedNumbers.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200">
                <span className="text-xs font-semibold text-slate-500 mr-1">Elegidos:</span>
                {selectedNumbers.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => toggleNumber(n)}
                    className="inline-flex items-center gap-1 rounded-md bg-[#0E1F36] text-[#F5C451] px-2 py-0.5 text-xs font-bold cursor-pointer"
                  >
                    {formatTicketNumber(n, rifa.total_numeros)} ×
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedNumbers([])}
                  className="ml-auto text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Limpiar
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              <div className="flex-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Cantidad de números aleatorios (máx. {availableCount})
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, availableCount)}
                  value={randomQty}
                  onChange={(e) => setRandomQty(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-bold text-slate-900 focus:border-[#0E1F36] focus:outline-none focus:ring-2 focus:ring-[#0E1F36]/15"
                />
              </div>
              <div className="flex items-center gap-1.5">
                {[1, 2, 5, 10].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={preset > availableCount}
                    onClick={() => setRandomQty(preset)}
                    className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      randomQty === preset
                        ? 'bg-[#0E1F36] border-[#0E1F36] text-[#F5C451]'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    +{preset}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Al guardar, el sistema bloqueará el inventario y asignará al azar exactamente{' '}
              <strong>{randomQty || 0}</strong>{' '}
              {randomQty === 1 ? 'número disponible' : 'números disponibles'} de forma atómica sin
              posibilidad de duplicados.
            </p>
          </div>
        )}

        {/* Notas opcionales */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
            Nota interna (opcional)
          </label>
          <input
            type="text"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Ej. Pagó por Bizum / Transferencia / Efectivo"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0E1F36] focus:outline-none focus:ring-2 focus:ring-[#0E1F36]/15"
          />
        </div>

        {/* Barra de resumen y botón guardar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl bg-[#0E1F36] px-5 py-4 text-white">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-300 font-semibold">
              Total a cobrar ({effectiveQty} {effectiveQty === 1 ? 'boleto' : 'boletos'})
            </p>
            <p className="text-2xl font-extrabold text-[#F5C451]">
              {formatCurrency(computedTotal, rifa.moneda)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onCancel && (
              <button
                type="button"
                disabled={submitting}
                onClick={handleCancel}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 disabled:opacity-50 text-white font-bold px-5 py-3 text-sm transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Cancelar</span>
              </button>
            )}
            <button
              type="submit"
              disabled={submitting || effectiveQty <= 0 || availableCount === 0}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5C451] hover:bg-amber-300 disabled:opacity-50 disabled:cursor-not-allowed text-[#0E1F36] font-extrabold px-6 py-3 text-sm shadow-lg transition-all cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Guardando venta...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 stroke-[3]" />
                  <span>Confirmar y Registrar Venta</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}

import { useMemo, useState } from 'react';
import { Check, Search, Shuffle, X } from 'lucide-react';
import type { Rifa } from '../../types/database';
import { formatCurrency, formatTicketNumber } from '../../lib/formatters';

type FilterMode = 'all' | 'available' | 'sold';

interface NumberBoardProps {
  rifa: Rifa;
  soldSet: Set<number>;
  selectedNumbers: number[];
  onToggleNumber: (num: number) => void;
  onQuickRandomPick: () => void;
}

export function NumberBoard({
  rifa,
  soldSet,
  selectedNumbers,
  onToggleNumber,
  onQuickRandomPick,
}: NumberBoardProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');

  const selectedSet = useMemo(() => new Set(selectedNumbers), [selectedNumbers]);

  const allNumbers = useMemo(
    () => Array.from({ length: rifa.total_numeros }, (_, i) => i),
    [rifa.total_numeros]
  );

  const visibleNumbers = useMemo(() => {
    const cleanQuery = search.trim();
    return allNumbers.filter((num) => {
      const isSold = soldSet.has(num);
      if (filter === 'available' && isSold) return false;
      if (filter === 'sold' && !isSold) return false;
      if (cleanQuery) {
        const formatted = formatTicketNumber(num, rifa.total_numeros);
        return formatted.includes(cleanQuery) || String(num) === cleanQuery;
      }
      return true;
    });
  }, [allNumbers, filter, rifa.total_numeros, search, soldSet]);

  const availableCount = rifa.total_numeros - soldSet.size;

  return (
    <section className="rounded-3xl bg-white shadow-xl border border-slate-200/80 p-5 sm:p-7 space-y-5">
      {/* Cabecera del Tablero estilo cartel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center justify-between md:justify-start gap-3">
          <h2 className="font-poster text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#081A38] whitespace-nowrap">
            Elige tu número
          </h2>
          <div className="inline-flex shrink-0 items-center overflow-hidden rounded-lg shadow-sm border border-slate-200 whitespace-nowrap">
            <span className="bg-[#F5C451] text-[#081A38] font-extrabold px-3 py-1 text-sm whitespace-nowrap">
              {formatCurrency(rifa.precio_boleto, rifa.moneda)}
            </span>
            <span className="bg-[#0B1E3D] text-white font-semibold px-3 py-1 text-xs uppercase tracking-wider whitespace-nowrap">
              Por participación
            </span>
          </div>
        </div>

        {/* Buscador y Filtros */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-initial min-w-[170px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              inputMode="numeric"
              value={search}
              onChange={(e) => setSearch(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="Buscar nº (ej. 07)"
              aria-label="Buscar número específico"
              className="w-full rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-8 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0B1E3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1E3D]/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            {(
              [
                ['all', `Todos (${rifa.total_numeros})`],
                ['available', `Libres (${availableCount})`],
                ['sold', `Vendidos (${soldSet.size})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-lg px-2.5 py-1.5 transition-all cursor-pointer ${
                  filter === key
                    ? 'bg-[#0B1E3D] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {availableCount > 0 && (
            <button
              type="button"
              onClick={onQuickRandomPick}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-[#0B1E3D] px-3 py-2 text-xs font-bold transition-colors cursor-pointer"
              title="Sugerir un número libre al azar"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Azar</span>
            </button>
          )}
        </div>
      </div>

      {/* Leyenda visual */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-2">
          <span className="w-4 h-4 rounded tile-row-0 border inline-block" />
          Disponible (clic para elegir)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-emerald-600 border border-emerald-700 inline-flex items-center justify-center text-white">
            <Check className="w-3 h-3" />
          </span>
          Seleccionado por ti
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-4 h-4 rounded bg-slate-100 border border-slate-300 relative inline-flex items-center justify-center overflow-hidden">
            <span className="text-rose-600 font-black text-[11px] leading-none">✕</span>
          </span>
          Vendido / Ocupado
        </span>
      </div>

      {/* Cuadrícula de Números */}
      {visibleNumbers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-12 text-center text-slate-500">
          <p className="font-semibold text-slate-700">No se encontraron números con ese filtro.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setFilter('all');
            }}
            className="mt-2 text-xs font-bold text-[#0B1E3D] underline cursor-pointer"
          >
            Ver tablero completo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5 sm:gap-2">
          {visibleNumbers.map((num) => {
            const isSold = soldSet.has(num);
            const isSelected = selectedSet.has(num);
            const rowPaletteIndex = Math.floor(num / 10) % 5;
            const formatted = formatTicketNumber(num, rifa.total_numeros);

            return (
              <button
                key={num}
                type="button"
                disabled={isSold}
                onClick={() => !isSold && onToggleNumber(num)}
                aria-label={
                  isSold
                    ? `Número ${formatted} ocupado`
                    : isSelected
                      ? `Número ${formatted} seleccionado`
                      : `Seleccionar número ${formatted}`
                }
                aria-pressed={isSelected}
                className={`relative flex items-center justify-center h-12 sm:h-14 rounded-lg border-2 font-poster text-lg sm:text-xl font-bold tracking-tight transition-all select-none ${
                  isSold
                    ? `tile-row-${rowPaletteIndex} opacity-80 cursor-not-allowed text-slate-900/80`
                    : isSelected
                      ? 'bg-emerald-600 border-emerald-800 text-white shadow-md scale-[1.04] ring-2 ring-amber-400 cursor-pointer z-10'
                      : `tile-row-${rowPaletteIndex} text-slate-950 hover:scale-[1.05] hover:border-emerald-600 hover:shadow-md cursor-pointer`
                }`}
              >
                <span className={isSold ? 'line-through decoration-rose-600/60' : ''}>
                  {formatted}
                </span>

                {/* Cruz Roja Icónica de la Imagen de Referencia para números vendidos */}
                {isSold && (
                  <svg
                    viewBox="0 0 40 40"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full p-1.5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.2)]"
                  >
                    <line
                      x1="6"
                      y1="6"
                      x2="34"
                      y2="34"
                      stroke="#E11D48"
                      strokeWidth="4.8"
                      strokeLinecap="round"
                    />
                    <line
                      x1="34"
                      y1="6"
                      x2="6"
                      y2="34"
                      stroke="#E11D48"
                      strokeWidth="4.8"
                      strokeLinecap="round"
                    />
                  </svg>
                )}

                {isSelected && !isSold && (
                  <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#F5C451] text-[#081A38] shadow border border-white">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

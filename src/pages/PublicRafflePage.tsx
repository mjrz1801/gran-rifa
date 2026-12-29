import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, RefreshCw, Ticket } from 'lucide-react';
import { raffleService } from '../services/raffleService';
import type { Rifa } from '../types/database';
import { PublicBoardSkeleton } from '../components/common/LoadingSpinner';
import { RaffleHero } from '../components/public/RaffleHero';
import { NumberBoard } from '../components/public/NumberBoard';
import { WhatsAppBar } from '../components/public/WhatsAppBar';
import { useToast } from '../contexts/ToastContext';
import { formatTicketNumber } from '../lib/formatters';

export function PublicRafflePage() {
  const [rifa, setRifa] = useState<Rifa | null>(null);
  const [soldNumbers, setSoldNumbers] = useState<number[]>([]);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { showToast } = useToast();

  const soldSet = useMemo(() => new Set(soldNumbers), [soldNumbers]);

  const loadData = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        else setRefreshing(true);

        const data = await raffleService.getPublicRaffle();
        setRifa(data.rifa);
        setSoldNumbers(data.soldNumbers);
        // Remover de la selección cualquier número que acabe de ser vendido
        const freshSold = new Set(data.soldNumbers);
        setSelectedNumbers((prev) => prev.filter((n) => !freshSold.has(n)));
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'No se pudo cargar la información de la rifa.',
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
    void loadData(false);
  }, [loadData]);

  const toggleNumber = (num: number) => {
    if (soldSet.has(num)) return;
    setSelectedNumbers((prev) =>
      prev.includes(num) ? prev.filter((n) => n !== num) : [...prev, num].sort((a, b) => a - b)
    );
  };

  const quickRandomPick = () => {
    if (!rifa) return;
    const pool: number[] = [];
    const selectedSet = new Set(selectedNumbers);
    for (let i = 0; i < rifa.total_numeros; i++) {
      if (!soldSet.has(i) && !selectedSet.has(i)) pool.push(i);
    }
    if (pool.length === 0) {
      showToast('Ya tienes seleccionados todos los números disponibles.', 'info');
      return;
    }
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    setSelectedNumbers((prev) => [...prev, chosen].sort((a, b) => a - b));
    showToast(`Número ${formatTicketNumber(chosen, rifa.total_numeros)} añadido a tu selección.`, 'success');
  };

  if (loading) {
    return <PublicBoardSkeleton />;
  }

  return (
    <div className="min-h-screen bg-slate-100 pb-28">
      {/* Barra superior compacta */}
      <header className="bg-[#081A38] text-white border-b border-white/10">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F5C451] text-[#081A38] font-black">
              <Ticket className="w-4 h-4" />
            </span>
            <span className="font-bold tracking-tight text-sm sm:text-base">
              Gran Rifa <span className="text-[#F5C451]">Oficial</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/40 bg-amber-400/10 hover:bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-200 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>CRM Admin</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-6">
        {!rifa ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-12 text-center shadow-sm space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#0B1E3D]/10 text-[#0B1E3D] flex items-center justify-center">
              <Ticket className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Próximamente nueva Gran Rifa</h1>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Aún no hay una rifa activa publicada. Si eres el administrador, ingresa al panel CRM para configurar una rifa o cargar datos de prueba.
            </p>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0B1E3D] hover:bg-[#132f5e] text-white font-semibold px-5 py-2.5 text-sm transition-colors"
            >
              <Lock className="w-4 h-4" />
              <span>Ir al Panel de Administración</span>
            </Link>
          </div>
        ) : (
          <>
            <RaffleHero rifa={rifa} soldCount={soldNumbers.length} />
            <NumberBoard
              rifa={rifa}
              soldSet={soldSet}
              selectedNumbers={selectedNumbers}
              onToggleNumber={toggleNumber}
              onQuickRandomPick={quickRandomPick}
            />
          </>
        )}
      </main>

      {rifa && (
        <WhatsAppBar
          rifa={rifa}
          selectedNumbers={selectedNumbers}
          onClear={() => setSelectedNumbers([])}
          onRemoveNumber={toggleNumber}
        />
      )}

      <footer className="max-w-5xl mx-auto px-4 pt-6 pb-8 text-center text-xs text-slate-500">
        <p>
          Tablero en tiempo real · Los datos personales de los participantes son privados y nunca se exponen en la vista pública.
        </p>
      </footer>
    </div>
  );
}

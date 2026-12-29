import { useMemo, useState } from 'react';
import {
  Dices,
  Loader2,
  MessageCircle,
  RotateCcw,
  Save,
  Sparkles,
  Trophy,
  AlertTriangle,
  History,
} from 'lucide-react';
import type { ModoSorteo, Rifa, SorteoLoteriaNino, VentaConNumeros } from '../../types/database';
import { formatSaleDate, formatTicketNumber } from '../../lib/formatters';
import {
  generateRandomLotteryNumber,
  isValidLotteryFiveDigit,
  resolveLoteriaNinoDraw,
} from '../../lib/loteriaNino';
import { buildWinnerWhatsAppUrl, sanitizePhoneForWhatsApp } from '../../lib/whatsapp';
import { raffleService } from '../../services/raffleService';
import { useToast } from '../../contexts/ToastContext';
import { StatusBadge } from '../common/StatusBadge';

interface LoteriaNinoDrawProps {
  rifa: Rifa;
  ventas: VentaConNumeros[];
  sorteos: SorteoLoteriaNino[];
  onDrawRecorded: () => Promise<void>;
}

export function LoteriaNinoDraw({
  rifa,
  ventas,
  sorteos,
  onDrawRecorded,
}: LoteriaNinoDrawProps) {
  const [primerPremio, setPrimerPremio] = useState('');
  const [segundoPremio, setSegundoPremio] = useState('');
  const [modo, setModo] = useState<ModoSorteo>('oficial');
  const [notas, setNotas] = useState('');
  const [rolling, setRolling] = useState(false);
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();

  const handleClearSimulation = () => {
    setPrimerPremio('');
    setSegundoPremio('');
    setNotas('');
    setModo('oficial');
    showToast('Campos del sorteo limpiados.', 'info');
  };

  const isValid = isValidLotteryFiveDigit(primerPremio) && isValidLotteryFiveDigit(segundoPremio);

  const resolution = useMemo(() => {
    if (!isValid) return null;
    try {
      return resolveLoteriaNinoDraw(primerPremio, segundoPremio, rifa.total_numeros, ventas);
    } catch {
      return null;
    }
  }, [isValid, primerPremio, rifa.total_numeros, segundoPremio, ventas]);

  const handleSimulateBombo = () => {
    if (rolling) return;
    setRolling(true);
    setModo('simulado');
    let ticks = 0;
    const interval = window.setInterval(() => {
      setPrimerPremio(generateRandomLotteryNumber());
      setSegundoPremio(generateRandomLotteryNumber());
      ticks += 1;
      if (ticks >= 14) {
        window.clearInterval(interval);
        setRolling(false);
        showToast('Bombo simulado ejecutado según las reglas de la Lotería del Niño.', 'info');
      }
    }, 65);
  };

  const handleRecordDraw = async () => {
    if (!isValid || !resolution) {
      showToast('Introduce números oficiales de 5 cifras para ambos premios.', 'error');
      return;
    }

    try {
      setSaving(true);
      await raffleService.recordLoteriaNinoDraw({
        rifa,
        ventas,
        primerPremioLoteria: primerPremio,
        segundoPremioLoteria: segundoPremio,
        modo,
        notas,
      });
      showToast('Acta del sorteo guardada correctamente en el historial.', 'success');
      setNotas('');
      await onDrawRecorded();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al registrar el sorteo.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner explicativo de la regla de Lotería del Niño */}
      <div className="rounded-2xl navy-poster-bg text-white p-6 border border-[#F5C451]/40 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#F5C451]">
              <Trophy className="w-4 h-4" />
              <span>Generador de Sorteo · Regla Lotería del Niño</span>
            </div>
            <h2 className="text-2xl font-extrabold mt-1">
              Resolución Automática de Ganadores
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
              Ingresa los números oficiales de 5 cifras premiados en la Lotería del Niño o simula un
              bombo de prueba. El sistema extrae automáticamente los números ganadores y localiza a
              los compradores en tu registro.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {(primerPremio || segundoPremio) && (
              <button
                type="button"
                onClick={handleClearSimulation}
                disabled={rolling}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 text-white font-bold px-4 py-3 text-xs sm:text-sm transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Limpiar</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleSimulateBombo}
              disabled={rolling}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5C451] hover:bg-amber-300 text-[#0E1F36] font-extrabold px-5 py-3 text-sm shadow-lg transition-transform hover:scale-[1.02] cursor-pointer disabled:opacity-60"
            >
              <Dices className={`w-5 h-5 ${rolling ? 'animate-spin' : ''}`} />
              <span>{rolling ? 'Girando bombo...' : 'Simular Bombo Aleatorio'}</span>
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
            <p className="font-extrabold text-[#F5C451] uppercase tracking-wider">
              Regla Primer Par (1.º Premio)
            </p>
            <p className="text-slate-200 mt-1">
              {rifa.regla_primer_premio || 'Las dos últimas cifras del primer premio'} · Ejemplo:{' '}
              <span className="font-mono text-slate-400">789</span>
              <span className="font-mono font-bold text-[#F5C451] underline">08</span> → Boleto{' '}
              <strong className="text-white">08</strong>
            </p>
          </div>
          <div className="rounded-xl bg-white/10 border border-white/15 p-3.5">
            <p className="font-extrabold text-[#F5C451] uppercase tracking-wider">
              Regla Segundo Par (2.º Premio)
            </p>
            <p className="text-slate-200 mt-1">
              {rifa.regla_segundo_premio || 'Las dos primeras cifras del segundo premio'} · Ejemplo:{' '}
              <span className="font-mono font-bold text-[#F5C451] underline">06</span>
              <span className="font-mono text-slate-400">766</span> → Boleto{' '}
              <strong className="text-white">06</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Formulario de entrada de premios de 5 cifras */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Input Primer Premio */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[#0E1F36]">
                1.º Premio Lotería del Niño (5 cifras)
              </label>
              <span className="text-[11px] font-semibold text-slate-500">Últimas cifras</span>
            </div>
            <input
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={primerPremio}
              onChange={(e) => {
                setModo('oficial');
                setPrimerPremio(e.target.value.replace(/[^\d]/g, '').slice(0, 5));
              }}
              placeholder="Ej. 78908"
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-center font-mono text-3xl font-extrabold tracking-[0.35em] text-[#0E1F36] focus:border-[#0E1F36] focus:outline-none"
            />
            {resolution && (
              <div className="flex items-center justify-between rounded-xl bg-[#0E1F36] px-4 py-2.5 text-white">
                <span className="text-xs text-slate-300">Extracción oficial:</span>
                <div className="font-mono text-lg tracking-widest">
                  <span className="text-slate-400">{resolution.extraction.primerPremioPrefijo}</span>
                  <span className="rounded bg-[#F5C451] text-[#0E1F36] font-black px-1.5 py-0.5 ml-0.5">
                    {resolution.extraction.primerPremioResaltado}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Input Segundo Premio */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[#0E1F36]">
                2.º Premio Lotería del Niño (5 cifras)
              </label>
              <span className="text-[11px] font-semibold text-slate-500">Primeras cifras</span>
            </div>
            <input
              type="text"
              inputMode="numeric"
              maxLength={5}
              value={segundoPremio}
              onChange={(e) => {
                setModo('oficial');
                setSegundoPremio(e.target.value.replace(/[^\d]/g, '').slice(0, 5));
              }}
              placeholder="Ej. 06766"
              className="w-full rounded-xl border-2 border-slate-300 bg-white px-4 py-3 text-center font-mono text-3xl font-extrabold tracking-[0.35em] text-[#0E1F36] focus:border-[#0E1F36] focus:outline-none"
            />
            {resolution && (
              <div className="flex items-center justify-between rounded-xl bg-[#0E1F36] px-4 py-2.5 text-white">
                <span className="text-xs text-slate-300">Extracción oficial:</span>
                <div className="font-mono text-lg tracking-widest">
                  <span className="rounded bg-[#F5C451] text-[#0E1F36] font-black px-1.5 py-0.5 mr-0.5">
                    {resolution.extraction.segundoPremioResaltado}
                  </span>
                  <span className="text-slate-400">{resolution.extraction.segundoPremioSufijo}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tarjetas de Ganadores Resueltos */}
        {resolution ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(
              [
                {
                  title: 'PRIMER PAR — 1.º Ganador',
                  rule: rifa.regla_primer_premio,
                  match: resolution.primerPar,
                },
                {
                  title: 'SEGUNDO PAR — 2.º Ganador',
                  rule: rifa.regla_segundo_premio,
                  match: resolution.segundoPar,
                },
              ] as const
            ).map((card) => {
              const ticketLabel = formatTicketNumber(card.match.numero, rifa.total_numeros);
              const winner = card.match.venta;

              return (
                <div
                  key={card.title}
                  className={`rounded-2xl border-2 p-5 transition-all ${
                    winner
                      ? 'border-emerald-400 bg-emerald-50/60'
                      : 'border-amber-300 bg-amber-50/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                        {card.title}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{card.rule}</p>
                    </div>
                    <span className="inline-flex h-12 min-w-[54px] items-center justify-center rounded-xl bg-[#0E1F36] text-[#F5C451] font-poster text-2xl font-bold px-3 shadow">
                      {ticketLabel}
                    </span>
                  </div>

                  {winner ? (
                    <div className="mt-4 pt-3 border-t border-emerald-200 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5" />
                            ¡Ganador localizado!
                          </p>
                          <p className="text-lg font-extrabold text-slate-900">
                            {winner.nombre_comprador}
                          </p>
                          <p className="text-xs text-slate-600">
                            {winner.telefono || 'Sin teléfono registrado'}
                          </p>
                        </div>
                        <StatusBadge status={winner.estado_pago} />
                      </div>

                      {sanitizePhoneForWhatsApp(winner.telefono || '') && (
                        <a
                          href={buildWinnerWhatsAppUrl(rifa, winner, card.match.numero, card.title)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-4 py-2.5 text-xs shadow transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                          <span>Notificar Ganador por WhatsApp</span>
                        </a>
                      )}
                    </div>
                  ) : (
                    <div className="mt-4 pt-3 border-t border-amber-200 flex items-center gap-2.5 text-amber-900">
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                      <p className="text-xs font-medium">
                        El número <strong>{ticketLabel}</strong> no tiene comprador registrado aún
                        (Número Vacante).
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800 font-medium">
            Introduce ambos números oficiales completos de 5 dígitos (del 00000 al 99999) para
            calcular los ganadores.
          </div>
        )}

        {/* Guardar acta del sorteo */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2 border-t border-slate-200">
          <input
            type="text"
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder="Observación o acta (ej. Sorteo oficial Lotería del Niño 06/01/2027)"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#0E1F36] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleRecordDraw()}
            disabled={!isValid || saving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0E1F36] hover:bg-[#19355c] disabled:opacity-50 text-[#F5C451] font-bold px-5 py-2.5 text-sm shadow cursor-pointer shrink-0"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>Guardar Resultado ({modo === 'oficial' ? 'Oficial' : 'Simulado'})</span>
          </button>
        </div>
      </div>

      {/* Historial de sorteos guardados */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <History className="w-4 h-4 text-[#0E1F36]" />
          <h3 className="text-sm font-extrabold text-slate-900">Historial de Sorteos Registrados</h3>
        </div>
        {sorteos.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            Aún no se han guardado resultados de sorteos para esta rifa.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-600 uppercase">
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4">1.º Premio Lotería</th>
                  <th className="py-3 px-4">Ganador Primer Par</th>
                  <th className="py-3 px-4">2.º Premio Lotería</th>
                  <th className="py-3 px-4">Ganador Segundo Par</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {sorteos.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {formatSaleDate(s.created_at)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 font-bold ${
                          s.modo_generacion === 'oficial'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {s.modo_generacion === 'oficial' ? 'Oficial' : 'Simulado'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">
                      {s.primer_premio_loteria} →{' '}
                      <span className="text-[#0E1F36] bg-amber-200 px-1.5 py-0.5 rounded">
                        {formatTicketNumber(s.numero_ganador_1, rifa.total_numeros)}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {s.ganador_1_nombre || <span className="text-slate-400">Vacante</span>}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">
                      {s.segundo_premio_loteria} →{' '}
                      <span className="text-[#0E1F36] bg-amber-200 px-1.5 py-0.5 rounded">
                        {formatTicketNumber(s.numero_ganador_2, rifa.total_numeros)}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {s.ganador_2_nombre || <span className="text-slate-400">Vacante</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

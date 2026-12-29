import { Wallet, TrendingUp, TicketCheck, Ticket } from 'lucide-react';
import type { DashboardMetrics } from '../../types/database';
import { formatCurrency } from '../../lib/formatters';

interface MetricsCardsProps {
  metrics: DashboardMetrics;
  moneda: string;
  totalNumeros: number;
}

export function MetricsCards({ metrics, moneda, totalNumeros }: MetricsCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {/* 1. Total Ingresado */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Ingresado
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-emerald-700">
              {formatCurrency(metrics.totalIngresado, moneda)}
            </p>
          </div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70">
            <Wallet className="w-5 h-5" />
          </span>
        </div>
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-emerald-700 font-semibold">
            Pagado: {formatCurrency(metrics.montoPagado, moneda)}
          </span>
          <span className="text-amber-700 font-semibold">
            Por confirmar: {formatCurrency(metrics.montoPorConfirmar, moneda)}
          </span>
        </div>
      </div>

      {/* 2. Monto Faltante */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Monto Faltante
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-amber-700">
              {formatCurrency(metrics.montoFaltante, moneda)}
            </p>
          </div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200/70">
            <TrendingUp className="w-5 h-5" />
          </span>
        </div>
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Recaudación total objetivo</span>
          <span className="font-bold text-slate-700">
            {formatCurrency(metrics.valorTotalRifa, moneda)}
          </span>
        </div>
      </div>

      {/* 3. Números Vendidos */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Números Vendidos
            </p>
            <div className="mt-1.5 flex items-baseline gap-2">
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                {metrics.numerosVendidos}{' '}
                <span className="text-base font-semibold text-slate-400">de {totalNumeros}</span>
              </p>
            </div>
          </div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#0E2448] border border-blue-200/70">
            <TicketCheck className="w-5 h-5" />
          </span>
        </div>
        <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500">Avance de inventario</span>
            <span className="font-bold text-[#0E2448]">{metrics.porcentajeVendido}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#0E2448] transition-all duration-300"
              style={{ width: `${Math.min(100, metrics.porcentajeVendido)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 4. Números Pendientes */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Números Pendientes
            </p>
            <p className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-slate-900">
              {metrics.numerosPendientes}
            </p>
          </div>
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700 border border-slate-200">
            <Ticket className="w-5 h-5" />
          </span>
        </div>
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Disponibles en web pública</span>
          <span className="font-semibold text-emerald-700">
            {metrics.numerosPendientes > 0 ? 'Venta abierta' : '¡Agotados!'}
          </span>
        </div>
      </div>
    </div>
  );
}

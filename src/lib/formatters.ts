import type { DashboardMetrics, Rifa, VentaConNumeros } from '../types/database';

/**
 * Calcula la cantidad de dígitos para mostrar números con ceros a la izquierda.
 * - 100 números (00..99) => 2 dígitos
 * - 1000 números (000..999) => 3 dígitos
 */
export function getTicketDigits(totalNumbers: number): number {
  const maxNumber = Math.max(totalNumbers - 1, 99);
  return Math.max(2, String(maxNumber).length);
}

/**
 * Formatea un número de boleto con ceros a la izquierda (ej. 4 -> "04" o "004").
 */
export function formatTicketNumber(num: number, totalNumbers: number): string {
  const digits = getTicketDigits(totalNumbers);
  return String(num).padStart(digits, '0');
}

/**
 * Formatea importes monetarios adaptándose a moneda europea (€) o símbolo prefijo ($).
 */
export function formatCurrency(amount: number, moneda = '€'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const hasDecimals = Math.abs(safe % 1) > 0.001;
  const formatted = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(safe);

  if (moneda === '€' || moneda.toUpperCase() === 'EUR') {
    return `${formatted} €`;
  }
  return `${moneda}${formatted}`;
}

/**
 * Formatea la fecha de sorteo estilo cabecera (ej. "6 DE ENERO DE 2027").
 */
export function formatDrawDateBanner(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
    .format(date)
    .toUpperCase();
}

/**
 * Formatea fecha corta de venta para tabla del CRM.
 */
export function formatSaleDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Resuelve la URL de imagen respetando rutas relativas y BASE_URL de Vite.
 */
export function resolveAssetUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const base = (import.meta.env?.BASE_URL as string | undefined) || '/';
  const clean = url.replace(/^\.\//, '').replace(/^\//, '');
  return `${base}${clean}`;
}

/**
 * Calcula las 4 métricas clave de inventario y finanzas + desglose de estado de pago.
 */
export function calculateMetrics(
  rifa: Rifa | null,
  ventas: VentaConNumeros[],
  soldCount: number
): DashboardMetrics {
  if (!rifa) {
    return {
      valorTotalRifa: 0,
      totalIngresado: 0,
      montoPagado: 0,
      montoPorConfirmar: 0,
      montoFaltante: 0,
      numerosVendidos: 0,
      numerosPendientes: 0,
      porcentajeVendido: 0,
    };
  }

  const valorTotalRifa = Number((rifa.total_numeros * rifa.precio_boleto).toFixed(2));
  const totalIngresado = Number(
    ventas.reduce((acc, v) => acc + Number(v.monto_total || 0), 0).toFixed(2)
  );
  const montoPagado = Number(
    ventas
      .filter((v) => v.estado_pago === 'pagado')
      .reduce((acc, v) => acc + Number(v.monto_total || 0), 0)
      .toFixed(2)
  );
  const montoPorConfirmar = Number(
    ventas
      .filter((v) => v.estado_pago !== 'pagado')
      .reduce((acc, v) => acc + Number(v.monto_total || 0), 0)
      .toFixed(2)
  );
  const montoFaltante = Number(Math.max(0, valorTotalRifa - totalIngresado).toFixed(2));
  const numerosVendidos = Math.min(soldCount, rifa.total_numeros);
  const numerosPendientes = Math.max(0, rifa.total_numeros - numerosVendidos);
  const porcentajeVendido =
    rifa.total_numeros > 0
      ? Number(((numerosVendidos / rifa.total_numeros) * 100).toFixed(1))
      : 0;

  return {
    valorTotalRifa,
    totalIngresado,
    montoPagado,
    montoPorConfirmar,
    montoFaltante,
    numerosVendidos,
    numerosPendientes,
    porcentajeVendido,
  };
}

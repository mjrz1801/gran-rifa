import type { Rifa, VentaConNumeros } from '../types/database';
import { formatCurrency, formatTicketNumber } from './formatters';

/**
 * Normaliza un número telefónico eliminando espacios, guiones y símbolos no numéricos.
 */
export function sanitizePhoneForWhatsApp(phone: string): string {
  return phone.replace(/[^\d]/g, '');
}

/**
 * Construye el enlace directo wa.me prellenado para reservar boletos desde la web pública.
 */
export function buildReservationWhatsAppUrl(rifa: Rifa, selectedNumbers: number[]): string {
  const sorted = [...selectedNumbers].sort((a, b) => a - b);
  const formattedList = sorted.map((n) => formatTicketNumber(n, rifa.total_numeros)).join(', ');
  const total = sorted.length * rifa.precio_boleto;

  const lines = [
    `¡Hola! Quiero reservar boletos para la *${rifa.subtitulo} — ${rifa.titulo}*.`,
    ``,
    `🎟️ *Números elegidos (${sorted.length}):* ${formattedList}`,
    `💰 *Total a pagar:* ${formatCurrency(total, rifa.moneda)}`,
    ``,
    `¿Me confirmas los datos para realizar el pago y registrar mi compra?`,
  ];

  const cleanPhone = sanitizePhoneForWhatsApp(rifa.whatsapp_contacto);
  const encoded = encodeURIComponent(lines.join('\n'));
  return cleanPhone ? `https://wa.me/${cleanPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

/**
 * Construye el enlace wa.me para enviar comprobante o escribir a un comprador desde el CRM.
 */
export function buildBuyerReceiptWhatsAppUrl(rifa: Rifa, venta: VentaConNumeros): string {
  const formattedList = [...venta.numeros]
    .sort((a, b) => a - b)
    .map((n) => formatTicketNumber(n, rifa.total_numeros))
    .join(', ');

  const statusLabel =
    venta.estado_pago === 'pagado'
      ? 'PAGADO ✅'
      : venta.estado_pago === 'sin_confirmar'
        ? 'SIN CONFIRMAR ⏳'
        : 'PENDIENTE DE PAGO ⚠️';

  const lines = [
    `Hola *${venta.nombre_comprador}* 👋`,
    `Te comparto tu comprobante de participación en *${rifa.subtitulo} · ${rifa.titulo}*:`,
    ``,
    `🎟️ *Tus números (${venta.cantidad_numeros}):* ${formattedList}`,
    `💶 *Importe:* ${formatCurrency(venta.monto_total, rifa.moneda)}`,
    `📌 *Estado:* ${statusLabel}`,
    ``,
    `¡Mucha suerte en el sorteo! 🍀`,
  ];

  const cleanPhone = sanitizePhoneForWhatsApp(venta.telefono);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

/**
 * Construye el enlace wa.me para felicitar a un ganador del sorteo Lotería del Niño.
 */
export function buildWinnerWhatsAppUrl(
  rifa: Rifa,
  venta: VentaConNumeros,
  winningNumber: number,
  prizeLabel: string
): string {
  const numText = formatTicketNumber(winningNumber, rifa.total_numeros);
  const lines = [
    `🎉🏆 ¡ENHORABUENA *${venta.nombre_comprador}*! 🏆🎉`,
    ``,
    `Tu número *${numText}* ha resultado GANADOR del *${prizeLabel}* en nuestra rifa *${rifa.titulo}* (${rifa.subtitulo}).`,
    ``,
    `Escríbenos para coordinar la entrega de tu premio. ¡Felicidades!`,
  ];

  const cleanPhone = sanitizePhoneForWhatsApp(venta.telefono);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
}

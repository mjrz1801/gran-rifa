import { describe, expect, it } from 'vitest';
import {
  calculateMetrics,
  formatCurrency,
  formatTicketNumber,
  getTicketDigits,
} from '../src/lib/formatters';
import { buildReservationWhatsAppUrl, sanitizePhoneForWhatsApp } from '../src/lib/whatsapp';
import type { Rifa, VentaConNumeros } from '../src/types/database';

const mockRifa: Rifa = {
  id: 'rifa-1',
  titulo: '2 PARES DE ZAPATILLAS DE FÚTBOL PUMA',
  subtitulo: 'LOTERÍA DEL NIÑO',
  descripcion: 'Gran rifa',
  imagen_url: '',
  precio_boleto: 2,
  moneda: '€',
  total_numeros: 100,
  fecha_sorteo: '2027-01-06T12:00:00Z',
  whatsapp_contacto: '+34 600 123 456',
  organizador: 'Amigos del Fútbol',
  patrocinador: 'Sabores del Inka',
  regla_primer_premio: 'Las dos últimas cifras del primer premio',
  regla_segundo_premio: 'Las dos primeras cifras del segundo premio',
  activa: true,
  created_at: '2026-12-20T00:00:00Z',
};

describe('Formateo de boletos, moneda y métricas financieras', () => {
  it('formatea números con ceros a la izquierda según total_numeros', () => {
    expect(getTicketDigits(100)).toBe(2);
    expect(formatTicketNumber(0, 100)).toBe('00');
    expect(formatTicketNumber(7, 100)).toBe('07');
    expect(formatTicketNumber(99, 100)).toBe('99');

    expect(getTicketDigits(1000)).toBe(3);
    expect(formatTicketNumber(4, 1000)).toBe('004');
    expect(formatTicketNumber(45, 1000)).toBe('045');
    expect(formatTicketNumber(999, 1000)).toBe('999');
  });

  it('formatea moneda en euros y dólares', () => {
    expect(formatCurrency(10, '€')).toBe('10 €');
    expect(formatCurrency(12.5, '€')).toBe('12,50 €');
    expect(formatCurrency(25, '$')).toBe('$25');
  });

  it('calcula correctamente las 4 métricas y el desglose pagado/por confirmar', () => {
    const ventas: VentaConNumeros[] = [
      {
        id: '1',
        rifa_id: 'rifa-1',
        nombre_comprador: 'Mario',
        telefono: '6001',
        cantidad_numeros: 5,
        monto_total: 10,
        estado_pago: 'pagado',
        modo_asignacion: 'manual',
        created_at: '2026-12-20T00:00:00Z',
        numeros: [4, 6, 12, 16, 29],
      },
      {
        id: '2',
        rifa_id: 'rifa-1',
        nombre_comprador: 'Antonio',
        telefono: '6002',
        cantidad_numeros: 5,
        monto_total: 10,
        estado_pago: 'sin_confirmar',
        modo_asignacion: 'aleatorio',
        created_at: '2026-12-20T01:00:00Z',
        numeros: [5, 9, 13, 44, 82],
      },
    ];

    const metrics = calculateMetrics(mockRifa, ventas, 10);
    expect(metrics.valorTotalRifa).toBe(200);
    expect(metrics.totalIngresado).toBe(20);
    expect(metrics.montoPagado).toBe(10);
    expect(metrics.montoPorConfirmar).toBe(10);
    expect(metrics.montoFaltante).toBe(180);
    expect(metrics.numerosVendidos).toBe(10);
    expect(metrics.numerosPendientes).toBe(90);
    expect(metrics.porcentajeVendido).toBe(10);
  });

  it('construye enlaces wa.me prellenados con números y total a pagar', () => {
    expect(sanitizePhoneForWhatsApp('+34 600-123-456')).toBe('34600123456');
    const url = buildReservationWhatsAppUrl(mockRifa, [29, 4, 6]);
    expect(url.startsWith('https://wa.me/34600123456?text=')).toBe(true);
    const decoded = decodeURIComponent(url.split('?text=')[1]);
    expect(decoded).toContain('04, 06, 29');
    expect(decoded).toContain('6 €');
  });
});

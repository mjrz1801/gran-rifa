import { describe, expect, it } from 'vitest';
import {
  extractLoteriaNinoWinners,
  generateRandomLotteryNumber,
  isValidLotteryFiveDigit,
  resolveLoteriaNinoDraw,
} from '../src/lib/loteriaNino';
import type { VentaConNumeros } from '../src/types/database';

describe('Reglas de Sorteo Lotería del Niño', () => {
  it('valida números de exactamente 5 cifras', () => {
    expect(isValidLotteryFiveDigit('78908')).toBe(true);
    expect(isValidLotteryFiveDigit('00001')).toBe(true);
    expect(isValidLotteryFiveDigit('1234')).toBe(false);
    expect(isValidLotteryFiveDigit('123456')).toBe(false);
    expect(isValidLotteryFiveDigit('12a45')).toBe(false);
  });

  it('extrae las dos últimas cifras del primer premio y las dos primeras del segundo premio (100 números)', () => {
    const result = extractLoteriaNinoWinners('78908', '06766', 100);
    expect(result.numeroGanador1).toBe(8);
    expect(result.numeroGanador2).toBe(6);
    expect(result.primerPremioPrefijo).toBe('789');
    expect(result.primerPremioResaltado).toBe('08');
    expect(result.segundoPremioResaltado).toBe('06');
    expect(result.segundoPremioSufijo).toBe('766');
  });

  it('soporta rifas de 1000 números extrayendo 3 cifras', () => {
    const result = extractLoteriaNinoWinners('54321', '87654', 1000);
    expect(result.digitosExtraidos).toBe(3);
    expect(result.numeroGanador1).toBe(321);
    expect(result.numeroGanador2).toBe(876);
  });

  it('lanza error si algún número de lotería no tiene 5 dígitos', () => {
    expect(() => extractLoteriaNinoWinners('123', '06766', 100)).toThrow();
    expect(() => extractLoteriaNinoWinners('78908', '999', 100)).toThrow();
  });

  it('resuelve ganadores contra el listado de ventas y marca vacantes cuando corresponde', () => {
    const ventas: VentaConNumeros[] = [
      {
        id: 'v1',
        rifa_id: 'r1',
        nombre_comprador: 'Mario',
        telefono: '+34 611 200 101',
        cantidad_numeros: 2,
        monto_total: 4,
        estado_pago: 'pagado',
        modo_asignacion: 'manual',
        created_at: new Date().toISOString(),
        numeros: [4, 6],
      },
      {
        id: 'v2',
        rifa_id: 'r1',
        nombre_comprador: 'David',
        telefono: '+34 611 200 110',
        cantidad_numeros: 1,
        monto_total: 2,
        estado_pago: 'sin_confirmar',
        modo_asignacion: 'manual',
        created_at: new Date().toISOString(),
        numeros: [8],
      },
    ];

    const resolved = resolveLoteriaNinoDraw('78908', '06766', 100, ventas);
    expect(resolved.primerPar.numero).toBe(8);
    expect(resolved.primerPar.venta?.nombre_comprador).toBe('David');
    expect(resolved.segundoPar.numero).toBe(6);
    expect(resolved.segundoPar.venta?.nombre_comprador).toBe('Mario');

    const vacant = resolveLoteriaNinoDraw('12399', '98765', 100, ventas);
    expect(vacant.primerPar.venta).toBeNull();
    expect(vacant.segundoPar.venta).toBeNull();
  });

  it('genera números aleatorios válidos de 5 cifras', () => {
    for (let i = 0; i < 20; i++) {
      expect(isValidLotteryFiveDigit(generateRandomLotteryNumber())).toBe(true);
    }
  });
});

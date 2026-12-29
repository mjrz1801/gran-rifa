import type { VentaConNumeros } from '../types/database';
import { getTicketDigits } from './formatters';

export interface LoteriaNinoExtraction {
  primerPremioLoteria: string;
  segundoPremioLoteria: string;
  numeroGanador1: number;
  numeroGanador2: number;
  digitosExtraidos: number;
  primerPremioPrefijo: string;
  primerPremioResaltado: string;
  segundoPremioResaltado: string;
  segundoPremioSufijo: string;
}

export interface DrawWinnerMatch {
  numero: number;
  venta: VentaConNumeros | null;
}

export interface DrawResolution {
  extraction: LoteriaNinoExtraction;
  primerPar: DrawWinnerMatch;
  segundoPar: DrawWinnerMatch;
}

/**
 * Valida que el número de la Lotería del Niño sea exactamente de 5 cifras (00000 - 99999).
 */
export function isValidLotteryFiveDigit(value: string): boolean {
  return /^\d{5}$/.test(value.trim());
}

/**
 * Genera un número aleatorio oficial de 5 cifras (00000 - 99999) con ceros a la izquierda.
 */
export function generateRandomLotteryNumber(): string {
  const value = Math.floor(Math.random() * 100000);
  return String(value).padStart(5, '0');
}

/**
 * Aplica la regla oficial de la rifa basada en la Lotería del Niño:
 * - PRIMER PAR: Las dos últimas cifras del Primer Premio (para 100 números; o N últimas cifras si total_numeros = 1000).
 * - SEGUNDO PAR: Las dos primeras cifras del Segundo Premio (para 100 números; o N primeras cifras si total_numeros = 1000).
 */
export function extractLoteriaNinoWinners(
  primerPremio: string,
  segundoPremio: string,
  totalNumbers = 100
): LoteriaNinoExtraction {
  const p1 = primerPremio.trim();
  const p2 = segundoPremio.trim();

  if (!isValidLotteryFiveDigit(p1)) {
    throw new Error('El Primer Premio de la Lotería del Niño debe tener exactamente 5 cifras (ej. 78908).');
  }
  if (!isValidLotteryFiveDigit(p2)) {
    throw new Error('El Segundo Premio de la Lotería del Niño debe tener exactamente 5 cifras (ej. 06766).');
  }

  const digits = Math.min(5, getTicketDigits(totalNumbers));
  const lastSlice = p1.slice(-digits);
  const firstSlice = p2.slice(0, digits);

  const num1 = parseInt(lastSlice, 10) % totalNumbers;
  const num2 = parseInt(firstSlice, 10) % totalNumbers;

  return {
    primerPremioLoteria: p1,
    segundoPremioLoteria: p2,
    numeroGanador1: num1,
    numeroGanador2: num2,
    digitosExtraidos: digits,
    primerPremioPrefijo: p1.slice(0, 5 - digits),
    primerPremioResaltado: lastSlice,
    segundoPremioResaltado: firstSlice,
    segundoPremioSufijo: p2.slice(digits),
  };
}

/**
 * Cruza los números ganadores de la Lotería del Niño contra las ventas registradas.
 */
export function resolveLoteriaNinoDraw(
  primerPremio: string,
  segundoPremio: string,
  totalNumbers: number,
  ventas: VentaConNumeros[]
): DrawResolution {
  const extraction = extractLoteriaNinoWinners(primerPremio, segundoPremio, totalNumbers);

  const findWinnerSale = (targetNumber: number): VentaConNumeros | null => {
    return ventas.find((venta) => venta.numeros.includes(targetNumber)) ?? null;
  };

  return {
    extraction,
    primerPar: {
      numero: extraction.numeroGanador1,
      venta: findWinnerSale(extraction.numeroGanador1),
    },
    segundoPar: {
      numero: extraction.numeroGanador2,
      venta: findWinnerSale(extraction.numeroGanador2),
    },
  };
}

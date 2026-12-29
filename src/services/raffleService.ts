import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { resolveLoteriaNinoDraw } from '../lib/loteriaNino';
import type {
  AdminDashboardData,
  CreateManualSaleInput,
  CreateRandomSaleInput,
  EstadoPago,
  ModoSorteo,
  NumeroVendido,
  PublicRaffleData,
  Rifa,
  RifaConfigInput,
  SorteoLoteriaNino,
  Venta,
  VentaConNumeros,
} from '../types/database';

const LOCAL_STORAGE_KEY = 'gran_rifa_crm_store_v1';

interface LocalStoreState {
  rifas: Rifa[];
  ventas: Venta[];
  numeros_vendidos: NumeroVendido[];
  sorteos: SorteoLoteriaNino[];
}

let memoryStore: LocalStoreState = {
  rifas: [],
  ventas: [],
  numeros_vendidos: [],
  sorteos: [],
};

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function hasBrowserStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function loadLocalStore(): LocalStoreState {
  if (hasBrowserStorage()) {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<LocalStoreState>;
        return {
          rifas: parsed.rifas ?? [],
          ventas: parsed.ventas ?? [],
          numeros_vendidos: parsed.numeros_vendidos ?? [],
          sorteos: parsed.sorteos ?? [],
        };
      } catch {
        // Ignore corrupted state
      }
    }
    // Initialize with reference poster dataset on first visitor load in Demo Mode so the public page is immediately compelling
    const initial = buildReferencePosterStore();
    saveLocalStore(initial);
    return initial;
  }
  return memoryStore;
}

function saveLocalStore(state: LocalStoreState): void {
  memoryStore = state;
  if (hasBrowserStorage()) {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  }
}

export function resetLocalDemoStore(empty = true): void {
  const next: LocalStoreState = empty
    ? { rifas: [], ventas: [], numeros_vendidos: [], sorteos: [] }
    : buildReferencePosterStore();
  saveLocalStore(next);
}

function buildDefaultRifa(): Rifa {
  const now = new Date().toISOString();
  return {
    id: createId(),
    titulo: '2 PARES DE ZAPATILLAS DE FÚTBOL PUMA',
    subtitulo: 'LOTERÍA DEL NIÑO',
    descripcion:
      'Participa en nuestra Gran Rifa de Lotería del Niño y llévate uno de los 2 pares de zapatillas de fútbol PUMA de última generación. Sorteo transparente vinculado a los premios oficiales de la Lotería del Niño.',
    imagen_url: './images/premio-zapatillas-puma-real.jpg',
    precio_boleto: 2,
    moneda: '€',
    total_numeros: 100,
    fecha_sorteo: '2027-01-06T12:00:00+01:00',
    whatsapp_contacto: '+34 674 92 84 20',
    organizador: 'Amigos del Fútbol',
    organizador_logo_url: './images/logo-organiza.png',
    patrocinador: 'Sabores del Inka',
    patrocinador_logo_url: './images/logo-patrocina.png',
    regla_primer_premio: 'Las dos últimas cifras del primer premio',
    regla_segundo_premio: 'Las dos primeras cifras del segundo premio',
    activa: true,
    created_at: now,
    updated_at: now,
  };
}

/**
 * Construye el estado inicial fiel a las imágenes de referencia (10 compradores, 30 boletos).
 */
function buildReferencePosterStore(): LocalStoreState {
  const rifa = buildDefaultRifa();
  const baseTime = new Date('2026-12-20T10:00:00Z').getTime();

  const referenceSales: Array<{
    nombre: string;
    telefono: string;
    numeros: number[];
    estado: EstadoPago;
    modo: 'manual' | 'aleatorio';
  }> = [
    { nombre: 'Mario', telefono: '', numeros: [4, 6, 12, 16, 29], estado: 'pagado', modo: 'manual' },
    { nombre: 'Ricardo', telefono: '', numeros: [3, 7, 17, 37, 47, 57], estado: 'pagado', modo: 'manual' },
    { nombre: 'Antonio', telefono: '', numeros: [5, 9, 13, 44, 82], estado: 'sin_confirmar', modo: 'manual' },
    { nombre: 'Cristian', telefono: '', numeros: [15, 21], estado: 'sin_confirmar', modo: 'aleatorio' },
    { nombre: 'Rex', telefono: '', numeros: [23, 24], estado: 'pagado', modo: 'manual' },
    { nombre: 'Claudia', telefono: '', numeros: [18], estado: 'pagado', modo: 'manual' },
    { nombre: 'William', telefono: '', numeros: [10, 11, 14, 30], estado: 'sin_confirmar', modo: 'aleatorio' },
    { nombre: 'Prima Yahaira', telefono: '', numeros: [50], estado: 'pagado', modo: 'manual' },
    { nombre: 'Antonio Portero', telefono: '', numeros: [75], estado: 'pendiente_pago', modo: 'manual' },
    { nombre: 'David', telefono: '', numeros: [8, 55, 93], estado: 'sin_confirmar', modo: 'aleatorio' },
    { nombre: 'Por asignar (nuevos del tablero)', telefono: '', numeros: [1, 19, 20, 25, 26, 27, 33, 34, 40, 52, 59], estado: 'sin_confirmar', modo: 'manual' },
  ];

  const ventas: Venta[] = [];
  const numeros_vendidos: NumeroVendido[] = [];

  referenceSales.forEach((item, idx) => {
    const ventaId = createId();
    const createdAt = new Date(baseTime + idx * 3600_000 * 6).toISOString();
    ventas.push({
      id: ventaId,
      rifa_id: rifa.id,
      nombre_comprador: item.nombre,
      telefono: item.telefono,
      cantidad_numeros: item.numeros.length,
      monto_total: Number((item.numeros.length * rifa.precio_boleto).toFixed(2)),
      estado_pago: item.estado,
      modo_asignacion: item.modo,
      notas: null,
      created_at: createdAt,
    });

    item.numeros.forEach((numero) => {
      numeros_vendidos.push({
        id: createId(),
        rifa_id: rifa.id,
        venta_id: ventaId,
        numero,
        created_at: createdAt,
      });
    });
  });

  return {
    rifas: [rifa],
    ventas,
    numeros_vendidos,
    sorteos: [],
  };
}

function hydrateVentas(ventas: Venta[], numeros: NumeroVendido[]): VentaConNumeros[] {
  const byVenta = new Map<string, number[]>();
  for (const row of numeros) {
    const list = byVenta.get(row.venta_id) ?? [];
    list.push(row.numero);
    byVenta.set(row.venta_id, list);
  }
  return ventas
    .map((v) => ({
      ...v,
      monto_total: Number(v.monto_total),
      numeros: (byVenta.get(v.id) ?? []).sort((a, b) => a - b),
    }))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

function pickRandomNumbers(available: number[], count: number): number[] {
  const pool = [...available];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count).sort((a, b) => a - b);
}

export const raffleService = {
  isLiveSupabase(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  /**
   * Módulo 1 (Público): obtiene la rifa activa y únicamente los números ocupados.
   * Nunca consulta la tabla ventas ni expone datos de compradores.
   */
  async getPublicRaffle(): Promise<PublicRaffleData> {
    if (supabase) {
      const { data: rifa, error: rifaError } = await supabase
        .from('rifas')
        .select('*')
        .eq('activa', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (rifaError) throw new Error(rifaError.message);
      if (!rifa) return { rifa: null, soldNumbers: [] };

      const { data: nums, error: numsError } = await supabase
        .from('numeros_vendidos')
        .select('numero')
        .eq('rifa_id', rifa.id);

      if (numsError) throw new Error(numsError.message);

      return {
        rifa: { ...rifa, precio_boleto: Number(rifa.precio_boleto) } as Rifa,
        soldNumbers: (nums ?? []).map((n) => Number(n.numero)).sort((a, b) => a - b),
      };
    }

    const store = loadLocalStore();
    const activeRifa = store.rifas.find((r) => r.activa) ?? store.rifas[0] ?? null;
    if (!activeRifa) return { rifa: null, soldNumbers: [] };

    const soldNumbers = store.numeros_vendidos
      .filter((n) => n.rifa_id === activeRifa.id)
      .map((n) => n.numero)
      .sort((a, b) => a - b);

    return { rifa: activeRifa, soldNumbers };
  },

  /**
   * Módulo 2 (CRM Protegido): obtiene rifas, ventas completas con números y sorteos.
   */
  async getAdminDashboard(): Promise<AdminDashboardData> {
    if (supabase) {
      const { data: rifas, error: rifasError } = await supabase
        .from('rifas')
        .select('*')
        .order('created_at', { ascending: false });

      if (rifasError) throw new Error(rifasError.message);

      const normalizedRifas = (rifas ?? []).map((r) => ({
        ...r,
        precio_boleto: Number(r.precio_boleto),
      })) as Rifa[];

      const activeRifa = normalizedRifas.find((r) => r.activa) ?? normalizedRifas[0] ?? null;
      if (!activeRifa) {
        return { rifas: [], activeRifa: null, ventas: [], soldNumbers: [], sorteos: [] };
      }

      const [ventasRes, numsRes, sorteosRes] = await Promise.all([
        supabase
          .from('ventas')
          .select('*')
          .eq('rifa_id', activeRifa.id)
          .order('created_at', { ascending: false }),
        supabase.from('numeros_vendidos').select('*').eq('rifa_id', activeRifa.id),
        supabase
          .from('sorteos')
          .select('*')
          .eq('rifa_id', activeRifa.id)
          .order('created_at', { ascending: false }),
      ]);

      if (ventasRes.error) throw new Error(ventasRes.error.message);
      if (numsRes.error) throw new Error(numsRes.error.message);
      if (sorteosRes.error) throw new Error(sorteosRes.error.message);

      const nums = (numsRes.data ?? []) as NumeroVendido[];
      const ventas = hydrateVentas((ventasRes.data ?? []) as Venta[], nums);

      return {
        rifas: normalizedRifas,
        activeRifa,
        ventas,
        soldNumbers: nums.map((n) => Number(n.numero)).sort((a, b) => a - b),
        sorteos: (sorteosRes.data ?? []) as SorteoLoteriaNino[],
      };
    }

    const store = loadLocalStore();
    const activeRifa = store.rifas.find((r) => r.activa) ?? store.rifas[0] ?? null;
    if (!activeRifa) {
      return { rifas: [], activeRifa: null, ventas: [], soldNumbers: [], sorteos: [] };
    }

    const nums = store.numeros_vendidos.filter((n) => n.rifa_id === activeRifa.id);
    const ventasRaw = store.ventas.filter((v) => v.rifa_id === activeRifa.id);
    const sorteos = store.sorteos
      .filter((s) => s.rifa_id === activeRifa.id)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    return {
      rifas: store.rifas,
      activeRifa,
      ventas: hydrateVentas(ventasRaw, nums),
      soldNumbers: nums.map((n) => n.numero).sort((a, b) => a - b),
      sorteos,
    };
  },

  /**
   * Registro de venta en Modo Manual con validación estricta anti-duplicados.
   */
  async createManualSale(input: CreateManualSaleInput): Promise<{ ventaId: string; numeros: number[]; montoTotal: number }> {
    const nombre = input.nombre_comprador.trim();
    const telefono = (input.telefono ?? '').trim();
    const uniqueNumbers = Array.from(new Set(input.numeros)).sort((a, b) => a - b);

    if (!nombre) throw new Error('El nombre completo del comprador es obligatorio.');
    if (uniqueNumbers.length === 0) throw new Error('Selecciona al menos un número disponible.');

    if (supabase) {
      const { data, error } = await supabase.rpc('registrar_venta_manual', {
        p_rifa_id: input.rifa_id,
        p_nombre_comprador: nombre,
        p_telefono: telefono,
        p_numeros: uniqueNumbers,
        p_estado_pago: input.estado_pago ?? 'pagado',
        p_notas: input.notas ?? null,
      });

      if (error) throw new Error(error.message);
      return {
        ventaId: data.venta_id as string,
        numeros: (data.numeros as number[]).map(Number),
        montoTotal: Number(data.monto_total),
      };
    }

    const store = loadLocalStore();
    const rifa = store.rifas.find((r) => r.id === input.rifa_id);
    if (!rifa) throw new Error('Rifa no encontrada.');

    for (const num of uniqueNumbers) {
      if (!Number.isInteger(num) || num < 0 || num >= rifa.total_numeros) {
        throw new Error(`El número ${num} está fuera del rango permitido (0 a ${rifa.total_numeros - 1}).`);
      }
    }

    const soldSet = new Set(
      store.numeros_vendidos.filter((n) => n.rifa_id === rifa.id).map((n) => n.numero)
    );
    const conflicts = uniqueNumbers.filter((n) => soldSet.has(n));
    if (conflicts.length > 0) {
      throw new Error(`Los siguientes números ya fueron vendidos: ${conflicts.join(', ')}`);
    }

    const ventaId = createId();
    const now = new Date().toISOString();
    const montoTotal = Number((uniqueNumbers.length * rifa.precio_boleto).toFixed(2));

    store.ventas.push({
      id: ventaId,
      rifa_id: rifa.id,
      nombre_comprador: nombre,
      telefono,
      cantidad_numeros: uniqueNumbers.length,
      monto_total: montoTotal,
      estado_pago: input.estado_pago ?? 'pagado',
      modo_asignacion: 'manual',
      notas: input.notas ?? null,
      created_at: now,
    });

    uniqueNumbers.forEach((numero) => {
      store.numeros_vendidos.push({
        id: createId(),
        rifa_id: rifa.id,
        venta_id: ventaId,
        numero,
        created_at: now,
      });
    });

    saveLocalStore(store);
    return { ventaId, numeros: uniqueNumbers, montoTotal };
  },

  /**
   * Registro de venta en Modo Aleatorio con asignación atómica entre los números libres.
   */
  async createRandomSale(input: CreateRandomSaleInput): Promise<{ ventaId: string; numeros: number[]; montoTotal: number }> {
    const nombre = input.nombre_comprador.trim();
    const telefono = (input.telefono ?? '').trim();
    const cantidad = Math.floor(input.cantidad);

    if (!nombre) throw new Error('El nombre completo del comprador es obligatorio.');
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new Error('Introduce una cantidad válida mayor que cero.');
    }

    if (supabase) {
      const { data, error } = await supabase.rpc('registrar_venta_aleatoria', {
        p_rifa_id: input.rifa_id,
        p_nombre_comprador: nombre,
        p_telefono: telefono,
        p_cantidad: cantidad,
        p_estado_pago: input.estado_pago ?? 'pagado',
        p_notas: input.notas ?? null,
      });

      if (error) throw new Error(error.message);
      return {
        ventaId: data.venta_id as string,
        numeros: (data.numeros as number[]).map(Number),
        montoTotal: Number(data.monto_total),
      };
    }

    const store = loadLocalStore();
    const rifa = store.rifas.find((r) => r.id === input.rifa_id);
    if (!rifa) throw new Error('Rifa no encontrada.');

    const soldSet = new Set(
      store.numeros_vendidos.filter((n) => n.rifa_id === rifa.id).map((n) => n.numero)
    );
    const available: number[] = [];
    for (let i = 0; i < rifa.total_numeros; i++) {
      if (!soldSet.has(i)) available.push(i);
    }

    if (cantidad > available.length) {
      throw new Error(
        `No hay suficientes números disponibles. Solicitados: ${cantidad}, Disponibles: ${available.length}.`
      );
    }

    const chosen = pickRandomNumbers(available, cantidad);
    const ventaId = createId();
    const now = new Date().toISOString();
    const montoTotal = Number((chosen.length * rifa.precio_boleto).toFixed(2));

    store.ventas.push({
      id: ventaId,
      rifa_id: rifa.id,
      nombre_comprador: nombre,
      telefono,
      cantidad_numeros: chosen.length,
      monto_total: montoTotal,
      estado_pago: input.estado_pago ?? 'pagado',
      modo_asignacion: 'aleatorio',
      notas: input.notas ?? null,
      created_at: now,
    });

    chosen.forEach((numero) => {
      store.numeros_vendidos.push({
        id: createId(),
        rifa_id: rifa.id,
        venta_id: ventaId,
        numero,
        created_at: now,
      });
    });

    saveLocalStore(store);
    return { ventaId, numeros: chosen, montoTotal };
  },

  /**
   * Actualiza el estado de pago de una venta (Pagado / Sin confirmar / Pendiente de pago).
   */
  async updateSaleStatus(ventaId: string, estadoPago: EstadoPago): Promise<void> {
    if (supabase) {
      const { error } = await supabase
        .from('ventas')
        .update({ estado_pago: estadoPago })
        .eq('id', ventaId);
      if (error) throw new Error(error.message);
      return;
    }

    const store = loadLocalStore();
    const sale = store.ventas.find((v) => v.id === ventaId);
    if (!sale) throw new Error('Venta no encontrada.');
    sale.estado_pago = estadoPago;
    saveLocalStore(store);
  },

  /**
   * Actualiza los datos y los números asignados de una venta de forma atómica,
   * recalculando automáticamente cantidad_numeros y monto_total.
   */
  async updateSaleDetails(
    ventaId: string,
    patch: {
      nombre_comprador: string;
      telefono: string;
      numeros: number[];
      estado_pago: EstadoPago;
      notas?: string | null;
    }
  ): Promise<{ ventaId: string; numeros: number[]; montoTotal: number }> {
    const nombre = patch.nombre_comprador.trim();
    const telefono = (patch.telefono ?? '').trim();
    const uniqueNumbers = Array.from(new Set(patch.numeros)).sort((a, b) => a - b);

    if (!nombre) throw new Error('El nombre del comprador es obligatorio.');
    if (uniqueNumbers.length === 0) {
      throw new Error(
        'La venta debe conservar al menos un número. Si deseas liberar todos, usa Liberar o Eliminar.'
      );
    }

    if (supabase) {
      const { data, error } = await supabase.rpc('actualizar_venta_completa', {
        p_venta_id: ventaId,
        p_nombre_comprador: nombre,
        p_telefono: telefono,
        p_numeros: uniqueNumbers,
        p_estado_pago: patch.estado_pago,
        p_notas: patch.notas?.trim() || null,
      });
      if (error) throw new Error(error.message);
      return {
        ventaId: data.venta_id as string,
        numeros: (data.numeros as number[]).map(Number),
        montoTotal: Number(data.monto_total),
      };
    }

    const store = loadLocalStore();
    const sale = store.ventas.find((v) => v.id === ventaId);
    if (!sale) throw new Error('Venta no encontrada.');
    const rifa = store.rifas.find((r) => r.id === sale.rifa_id);
    if (!rifa) throw new Error('Rifa asociada no encontrada.');

    for (const num of uniqueNumbers) {
      if (!Number.isInteger(num) || num < 0 || num >= rifa.total_numeros) {
        throw new Error(`El número ${num} está fuera del rango permitido (0 a ${rifa.total_numeros - 1}).`);
      }
    }

    const otherSoldSet = new Set(
      store.numeros_vendidos
        .filter((n) => n.rifa_id === sale.rifa_id && n.venta_id !== ventaId)
        .map((n) => n.numero)
    );
    const conflicts = uniqueNumbers.filter((n) => otherSoldSet.has(n));
    if (conflicts.length > 0) {
      throw new Error(`Los siguientes números ya pertenecen a otro comprador: ${conflicts.join(', ')}`);
    }

    const now = new Date().toISOString();
    store.numeros_vendidos = store.numeros_vendidos.filter((n) => n.venta_id !== ventaId);
    uniqueNumbers.forEach((numero) => {
      store.numeros_vendidos.push({
        id: createId(),
        rifa_id: sale.rifa_id,
        venta_id: ventaId,
        numero,
        created_at: now,
      });
    });

    const montoTotal = Number((uniqueNumbers.length * rifa.precio_boleto).toFixed(2));
    sale.nombre_comprador = nombre;
    sale.telefono = telefono;
    sale.cantidad_numeros = uniqueNumbers.length;
    sale.monto_total = montoTotal;
    sale.estado_pago = patch.estado_pago;
    sale.notas = patch.notas?.trim() || null;

    saveLocalStore(store);
    return { ventaId, numeros: uniqueNumbers, montoTotal };
  },

  /**
   * Actualiza directamente en base de datos el número de WhatsApp configurado para reservas públicas.
   */
  async updateWhatsAppContacto(rifaId: string, whatsappContacto: string): Promise<void> {
    const clean = whatsappContacto.trim();
    if (supabase) {
      const { error } = await supabase
        .from('rifas')
        .update({ whatsapp_contacto: clean })
        .eq('id', rifaId);
      if (error) throw new Error(error.message);
      return;
    }

    const store = loadLocalStore();
    const rifa = store.rifas.find((r) => r.id === rifaId);
    if (!rifa) throw new Error('Rifa no encontrada.');
    rifa.whatsapp_contacto = clean;
    rifa.updated_at = new Date().toISOString();
    saveLocalStore(store);
  },

  /**
   * Elimina una venta y libera automáticamente sus números (ON DELETE CASCADE).
   */
  async deleteSale(ventaId: string): Promise<void> {
    if (supabase) {
      const { error } = await supabase.from('ventas').delete().eq('id', ventaId);
      if (error) throw new Error(error.message);
      return;
    }

    const store = loadLocalStore();
    store.ventas = store.ventas.filter((v) => v.id !== ventaId);
    store.numeros_vendidos = store.numeros_vendidos.filter((n) => n.venta_id !== ventaId);
    saveLocalStore(store);
  },

  /**
   * Crea o actualiza la configuración de la rifa activa.
   */
  async saveRaffleConfig(rifaId: string | null, config: RifaConfigInput): Promise<Rifa> {
    if (!config.titulo.trim()) throw new Error('El título de la rifa es obligatorio.');
    if (config.precio_boleto <= 0) throw new Error('El precio por boleto debe ser mayor a 0.');
    if (config.total_numeros < 10 || config.total_numeros > 10000) {
      throw new Error('El total de números debe estar entre 10 y 10.000.');
    }

    if (supabase) {
      if (rifaId) {
        const { data, error } = await supabase
          .from('rifas')
          .update(config)
          .eq('id', rifaId)
          .select('*')
          .single();
        if (error) throw new Error(error.message);
        return { ...data, precio_boleto: Number(data.precio_boleto) } as Rifa;
      }

      const { data, error } = await supabase.from('rifas').insert(config).select('*').single();
      if (error) throw new Error(error.message);
      return { ...data, precio_boleto: Number(data.precio_boleto) } as Rifa;
    }

    const store = loadLocalStore();
    if (rifaId) {
      const idx = store.rifas.findIndex((r) => r.id === rifaId);
      if (idx === -1) throw new Error('Rifa no encontrada.');
      const maxSold = store.numeros_vendidos
        .filter((n) => n.rifa_id === rifaId)
        .reduce((max, n) => Math.max(max, n.numero), -1);
      if (maxSold >= config.total_numeros) {
        throw new Error(
          `No puedes reducir el total de números a ${config.total_numeros} porque el número ${maxSold} ya está vendido.`
        );
      }
      const updated: Rifa = {
        ...store.rifas[idx],
        ...config,
        updated_at: new Date().toISOString(),
      };
      store.rifas[idx] = updated;
      saveLocalStore(store);
      return updated;
    }

    const created: Rifa = {
      id: createId(),
      ...config,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    store.rifas.unshift(created);
    saveLocalStore(store);
    return created;
  },

  /**
   * Botón "Cargar datos de prueba": crea una rifa de ejemplo y simula 3 ventas
   * (1 manual y 2 aleatorias) cuando la base de datos está vacía.
   */
  async seedSampleData(): Promise<void> {
    if (supabase) {
      const { error } = await supabase.rpc('cargar_datos_prueba');
      if (error) throw new Error(error.message);
      return;
    }

    const store = loadLocalStore();
    if (store.rifas.length > 0) {
      throw new Error('La base de datos ya contiene una rifa activa.');
    }

    const rifa = buildDefaultRifa();
    store.rifas.push(rifa);
    saveLocalStore(store);

    // 1 venta manual + 2 ventas aleatorias
    await this.createManualSale({
      rifa_id: rifa.id,
      nombre_comprador: 'Mario',
      telefono: '+34 611 204 501',
      numeros: [4, 6, 12, 16, 29],
      estado_pago: 'pagado',
      notas: 'Venta inicial de prueba (Modo Manual)',
    });

    await this.createRandomSale({
      rifa_id: rifa.id,
      nombre_comprador: 'Ricardo',
      telefono: '+34 622 308 910',
      cantidad: 6,
      estado_pago: 'pagado',
      notas: 'Venta inicial de prueba (Modo Aleatorio)',
    });

    await this.createRandomSale({
      rifa_id: rifa.id,
      nombre_comprador: 'Antonio',
      telefono: '+34 633 419 722',
      cantidad: 5,
      estado_pago: 'sin_confirmar',
      notas: 'Venta inicial de prueba (Modo Aleatorio)',
    });
  },

  /**
   * Registra un sorteo basado en la regla de la Lotería del Niño en el historial.
   */
  async recordLoteriaNinoDraw(params: {
    rifa: Rifa;
    ventas: VentaConNumeros[];
    primerPremioLoteria: string;
    segundoPremioLoteria: string;
    modo: ModoSorteo;
    notas?: string;
  }): Promise<SorteoLoteriaNino> {
    const resolution = resolveLoteriaNinoDraw(
      params.primerPremioLoteria,
      params.segundoPremioLoteria,
      params.rifa.total_numeros,
      params.ventas
    );

    const payload = {
      rifa_id: params.rifa.id,
      primer_premio_loteria: resolution.extraction.primerPremioLoteria,
      segundo_premio_loteria: resolution.extraction.segundoPremioLoteria,
      numero_ganador_1: resolution.primerPar.numero,
      numero_ganador_2: resolution.segundoPar.numero,
      ganador_1_venta_id: resolution.primerPar.venta?.id ?? null,
      ganador_2_venta_id: resolution.segundoPar.venta?.id ?? null,
      ganador_1_nombre: resolution.primerPar.venta?.nombre_comprador ?? null,
      ganador_2_nombre: resolution.segundoPar.venta?.nombre_comprador ?? null,
      modo_generacion: params.modo,
      notas: params.notas?.trim() || null,
    };

    if (supabase) {
      const { data, error } = await supabase
        .from('sorteos')
        .insert(payload)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as SorteoLoteriaNino;
    }

    const store = loadLocalStore();
    const record: SorteoLoteriaNino = {
      id: createId(),
      ...payload,
      created_at: new Date().toISOString(),
    };
    store.sorteos.unshift(record);
    saveLocalStore(store);
    return record;
  },
};

import { beforeEach, describe, expect, it } from 'vitest';
import { raffleService, resetLocalDemoStore } from '../src/services/raffleService';

describe('Servicio de Rifas — Integridad, Ventas Manuales/Aleatorias y Liberación', () => {
  beforeEach(() => {
    resetLocalDemoStore(true);
  });

  it('permite cargar datos de prueba (1 rifa + 1 venta manual + 2 ventas aleatorias) solo cuando está vacío', async () => {
    const emptyBefore = await raffleService.getAdminDashboard();
    expect(emptyBefore.activeRifa).toBeNull();

    await raffleService.seedSampleData();
    const afterSeed = await raffleService.getAdminDashboard();

    expect(afterSeed.activeRifa).not.toBeNull();
    expect(afterSeed.ventas.length).toBe(3);
    expect(afterSeed.ventas.filter((v) => v.modo_asignacion === 'manual').length).toBe(1);
    expect(afterSeed.ventas.filter((v) => v.modo_asignacion === 'aleatorio').length).toBe(2);
    // 5 manual + 6 aleatorio + 5 aleatorio = 16 números únicos
    expect(afterSeed.soldNumbers.length).toBe(16);
    expect(new Set(afterSeed.soldNumbers).size).toBe(16);

    // No debe permitir sembrar de nuevo si ya existen datos
    await expect(raffleService.seedSampleData()).rejects.toThrow();
  });

  it('impide que dos ventas tomen el mismo número bajo cualquier circunstancia', async () => {
    await raffleService.seedSampleData();
    const { activeRifa } = await raffleService.getAdminDashboard();
    expect(activeRifa).not.toBeNull();

    // El número 4 ya fue asignado en la venta manual inicial
    await expect(
      raffleService.createManualSale({
        rifa_id: activeRifa!.id,
        nombre_comprador: 'Duplicado',
        telefono: '+34 600 999 888',
        numeros: [4, 77],
      })
    ).rejects.toThrow(/ya fueron vendidos/i);
  });

  it('asigna números aleatorios sin colisiones y valida límite disponible', async () => {
    const rifa = await raffleService.saveRaffleConfig(null, {
      titulo: 'Rifa Mini Test',
      subtitulo: 'TEST',
      descripcion: 'Rifa de 10 boletos',
      imagen_url: '',
      precio_boleto: 5,
      moneda: '$',
      total_numeros: 10,
      fecha_sorteo: '2027-01-06T12:00:00Z',
      whatsapp_contacto: '51999999999',
      organizador: 'Org',
      patrocinador: 'Pat',
      regla_primer_premio: 'Últimas 2',
      regla_segundo_premio: 'Primeras 2',
      activa: true,
    });

    const sale1 = await raffleService.createRandomSale({
      rifa_id: rifa.id,
      nombre_comprador: 'Comprador A',
      telefono: '999111222',
      cantidad: 6,
    });
    expect(sale1.numeros.length).toBe(6);
    expect(sale1.montoTotal).toBe(30);

    // Solo quedan 4 libres; pedir 5 debe fallar
    await expect(
      raffleService.createRandomSale({
        rifa_id: rifa.id,
        nombre_comprador: 'Comprador B',
        telefono: '999111333',
        cantidad: 5,
      })
    ).rejects.toThrow(/suficientes números disponibles/i);

    const sale2 = await raffleService.createRandomSale({
      rifa_id: rifa.id,
      nombre_comprador: 'Comprador B',
      telefono: '999111333',
      cantidad: 4,
    });
    expect(sale2.numeros.length).toBe(4);

    // Unión de ambos conjuntos cubre 0..9 sin duplicados
    const union = new Set([...sale1.numeros, ...sale2.numeros]);
    expect(union.size).toBe(10);
  });

  it('libera los números automáticamente al eliminar una venta y los hace disponibles en vista pública', async () => {
    const rifa = await raffleService.saveRaffleConfig(null, {
      titulo: 'Rifa Liberación',
      subtitulo: 'LOTERÍA DEL NIÑO',
      descripcion: 'Test',
      imagen_url: '',
      precio_boleto: 2,
      moneda: '€',
      total_numeros: 100,
      fecha_sorteo: '2027-01-06T12:00:00Z',
      whatsapp_contacto: '34600123456',
      organizador: 'Org',
      patrocinador: 'Pat',
      regla_primer_premio: 'Últimas 2',
      regla_segundo_premio: 'Primeras 2',
      activa: true,
    });

    const sale = await raffleService.createManualSale({
      rifa_id: rifa.id,
      nombre_comprador: 'Laura',
      telefono: '+34 655 000 111',
      numeros: [10, 20, 30],
    });

    let pub = await raffleService.getPublicRaffle();
    expect(pub.soldNumbers).toEqual([10, 20, 30]);

    await raffleService.deleteSale(sale.ventaId);

    pub = await raffleService.getPublicRaffle();
    expect(pub.soldNumbers).toEqual([]);
  });

  it('persiste los resultados del sorteo Lotería del Niño con los ganadores resueltos', async () => {
    await raffleService.seedSampleData();
    const dash = await raffleService.getAdminDashboard();
    expect(dash.activeRifa).not.toBeNull();

    // El número 04 y 06 pertenecen a Mario en seedSampleData
    const draw = await raffleService.recordLoteriaNinoDraw({
      rifa: dash.activeRifa!,
      ventas: dash.ventas,
      primerPremioLoteria: '55104',
      segundoPremioLoteria: '06999',
      modo: 'oficial',
      notas: 'Sorteo Oficial 6 de Enero 2027',
    });

    expect(draw.numero_ganador_1).toBe(4);
    expect(draw.numero_ganador_2).toBe(6);
    expect(draw.ganador_1_nombre).toBe('Mario');
    expect(draw.ganador_2_nombre).toBe('Mario');

    const updated = await raffleService.getAdminDashboard();
    expect(updated.sorteos.length).toBe(1);
  });

  it('permite ventas sin teléfono y actualizar número de WhatsApp de reservas', async () => {
    await raffleService.seedSampleData();
    const { activeRifa } = await raffleService.getAdminDashboard();
    expect(activeRifa).not.toBeNull();

    await raffleService.updateWhatsAppContacto(activeRifa!.id, '+34 674 92 84 20');
    const saleNoPhone = await raffleService.createManualSale({
      rifa_id: activeRifa!.id,
      nombre_comprador: 'Reserva Sin Telefono',
      telefono: '',
      numeros: [98, 99],
      estado_pago: 'sin_confirmar',
    });
    expect(saleNoPhone.numeros).toEqual([98, 99]);

    const after = await raffleService.getAdminDashboard();
    expect(after.activeRifa?.whatsapp_contacto).toBe('+34 674 92 84 20');
    const created = after.ventas.find((v) => v.id === saleNoPhone.ventaId);
    expect(created?.telefono).toBe('');
  });

  it('permite editar una venta agregando/quitando números, recalcula el monto y bloquea colisiones con otros compradores', async () => {
    await raffleService.seedSampleData();
    const before = await raffleService.getAdminDashboard();
    const mario = before.ventas.find((v) => v.nombre_comprador === 'Mario')!;
    const otherSale = before.ventas.find((v) => v.id !== mario.id)!;
    const otherNumber = otherSale.numeros[0];

    // Intentar robar un número de otro comprador debe fallar
    await expect(
      raffleService.updateSaleDetails(mario.id, {
        nombre_comprador: 'Mario',
        telefono: '',
        numeros: [...mario.numeros, otherNumber],
        estado_pago: 'pagado',
      })
    ).rejects.toThrow(/otro comprador/i);

    // Buscar un número libre para añadir a Mario y quitarle el número 4
    const soldSet = new Set(before.soldNumbers);
    let freeNum = 0;
    while (soldSet.has(freeNum)) freeNum++;

    const updatedNumbers = [...mario.numeros.filter((n) => n !== 4), freeNum, freeNum + 1].filter(
      (n) => !soldSet.has(n) || mario.numeros.includes(n)
    );

    const res = await raffleService.updateSaleDetails(mario.id, {
      nombre_comprador: 'Mario Actualizado',
      telefono: '',
      numeros: updatedNumbers,
      estado_pago: 'pagado',
    });

    expect(res.montoTotal).toBe(updatedNumbers.length * before.activeRifa!.precio_boleto);
    const after = await raffleService.getAdminDashboard();
    expect(after.soldNumbers.includes(4)).toBe(false);
    expect(after.soldNumbers.includes(freeNum)).toBe(true);
  });
});

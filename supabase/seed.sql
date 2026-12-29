-- ============================================================================
-- SEED OPCIONAL: REPLICA EXACTA DEL TABLERO DE REFERENCIA (30 NÚMEROS VENDIDOS)
-- ============================================================================
-- Ejecuta este script opcional en el SQL Editor de Supabase si deseas cargar
-- los 10 compradores y 30 boletos mostrados en la imagen de referencia.
-- ============================================================================

DO $$
DECLARE
  v_rifa_id uuid;
  v_venta_id uuid;
BEGIN
  SELECT id INTO v_rifa_id FROM public.rifas WHERE activa = true LIMIT 1;

  IF v_rifa_id IS NULL THEN
    INSERT INTO public.rifas (
      titulo, subtitulo, descripcion, imagen_url, precio_boleto, moneda,
      total_numeros, fecha_sorteo, whatsapp_contacto, organizador, patrocinador, activa
    ) VALUES (
      '2 PARES DE ZAPATILLAS DE FÚTBOL PUMA',
      'LOTERÍA DEL NIÑO',
      'Gran Rifa organizada por Amigos del Fútbol y patrocinada por Sabores del Inka. Participa por 2 pares de zapatillas de fútbol PUMA siguiendo los premios oficiales de la Lotería del Niño.',
      './images/premio-zapatillas-puma.jpg',
      2.00, '€', 100, '2027-01-06T12:00:00+01:00', '34600123456',
      'Amigos del Fútbol', 'Sabores del Inka', true
    ) RETURNING id INTO v_rifa_id;
  END IF;

  -- Mario: 04, 06, 12, 16, 29 (10 €, Pagado)
  INSERT INTO public.ventas (rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion)
  VALUES (v_rifa_id, 'Mario', '+34 611 200 101', 5, 10.00, 'pagado', 'manual') RETURNING id INTO v_venta_id;
  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero) VALUES (v_rifa_id, v_venta_id, 4), (v_rifa_id, v_venta_id, 6), (v_rifa_id, v_venta_id, 12), (v_rifa_id, v_venta_id, 16), (v_rifa_id, v_venta_id, 29);

  -- Ricardo: 03, 07, 17, 37, 47, 57 (12 €, Pagado)
  INSERT INTO public.ventas (rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion)
  VALUES (v_rifa_id, 'Ricardo', '+34 611 200 102', 6, 12.00, 'pagado', 'manual') RETURNING id INTO v_venta_id;
  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero) VALUES (v_rifa_id, v_venta_id, 3), (v_rifa_id, v_venta_id, 7), (v_rifa_id, v_venta_id, 17), (v_rifa_id, v_venta_id, 37), (v_rifa_id, v_venta_id, 47), (v_rifa_id, v_venta_id, 57);

  -- Antonio: 05, 09, 13, 44, 82 (10 €, Sin confirmar)
  INSERT INTO public.ventas (rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion)
  VALUES (v_rifa_id, 'Antonio', '+34 611 200 103', 5, 10.00, 'sin_confirmar', 'manual') RETURNING id INTO v_venta_id;
  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero) VALUES (v_rifa_id, v_venta_id, 5), (v_rifa_id, v_venta_id, 9), (v_rifa_id, v_venta_id, 13), (v_rifa_id, v_venta_id, 44), (v_rifa_id, v_venta_id, 82);

  -- Cristian: 15, 21 (4 €, Sin confirmar)
  INSERT INTO public.ventas (rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion)
  VALUES (v_rifa_id, 'Cristian', '+34 611 200 104', 2, 4.00, 'sin_confirmar', 'manual') RETURNING id INTO v_venta_id;
  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero) VALUES (v_rifa_id, v_venta_id, 15), (v_rifa_id, v_venta_id, 21);

  -- Rex: 23, 24 (4 €, Pagado)
  INSERT INTO public.ventas (rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion)
  VALUES (v_rifa_id, 'Rex', '+34 611 200 105', 2, 4.00, 'pagado', 'manual') RETURNING id INTO v_venta_id;
  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero) VALUES (v_rifa_id, v_venta_id, 23), (v_rifa_id, v_venta_id, 24);

  -- Claudia: 18 (2 €, Pagado)
  INSERT INTO public.ventas (rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion)
  VALUES (v_rifa_id, 'Claudia', '+34 611 200 106', 1, 2.00, 'pagado', 'manual') RETURNING id INTO v_venta_id;
  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero) VALUES (v_rifa_id, v_venta_id, 18);

  -- William: 10, 11, 14, 30 (8 €, Sin confirmar)
  INSERT INTO public.ventas (rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion)
  VALUES (v_rifa_id, 'William', '+34 611 200 107', 4, 8.00, 'sin_confirmar', 'manual') RETURNING id INTO v_venta_id;
  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero) VALUES (v_rifa_id, v_venta_id, 10), (v_rifa_id, v_venta_id, 11), (v_rifa_id, v_venta_id, 14), (v_rifa_id, v_venta_id, 30);

  -- Prima Yahaira: 50 (2 €, Pagado)
  INSERT INTO public.ventas (rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion)
  VALUES (v_rifa_id, 'Prima Yahaira', '+34 611 200 108', 1, 2.00, 'pagado', 'manual') RETURNING id INTO v_venta_id;
  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero) VALUES (v_rifa_id, v_venta_id, 50);

  -- Antonio Portero: 75 (2 €, Pendiente de pago)
  INSERT INTO public.ventas (rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion)
  VALUES (v_rifa_id, 'Antonio Portero', '+34 611 200 109', 1, 2.00, 'pendiente_pago', 'manual') RETURNING id INTO v_venta_id;
  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero) VALUES (v_rifa_id, v_venta_id, 75);

  -- David: 08, 55, 93 (6 €, Sin confirmar)
  INSERT INTO public.ventas (rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion)
  VALUES (v_rifa_id, 'David', '+34 611 200 110', 3, 6.00, 'sin_confirmar', 'manual') RETURNING id INTO v_venta_id;
  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero) VALUES (v_rifa_id, v_venta_id, 8), (v_rifa_id, v_venta_id, 55), (v_rifa_id, v_venta_id, 93);
END $$;

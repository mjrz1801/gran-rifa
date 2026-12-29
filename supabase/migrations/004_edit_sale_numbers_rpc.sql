-- ============================================================================
-- MIGRACIÓN 004: RPC ATÓMICA PARA EDITAR VENTA (AGREGAR/QUITAR NÚMEROS Y MONTO)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.actualizar_venta_completa(
  p_venta_id uuid,
  p_nombre_comprador text,
  p_telefono text DEFAULT '',
  p_numeros integer[] DEFAULT '{}',
  p_estado_pago text DEFAULT 'pagado',
  p_notas text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_venta public.ventas%ROWTYPE;
  v_rifa public.rifas%ROWTYPE;
  v_unique_numeros integer[];
  v_cantidad integer;
  v_monto numeric(10, 2);
  v_num integer;
  v_conflictos integer[];
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Acceso denegado: se requiere autenticación de administrador.';
  END IF;

  IF p_nombre_comprador IS NULL OR char_length(trim(p_nombre_comprador)) = 0 THEN
    RAISE EXCEPTION 'El nombre del comprador es obligatorio.';
  END IF;

  SELECT * INTO v_venta FROM public.ventas WHERE id = p_venta_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venta no encontrada.';
  END IF;

  -- Bloquear la rifa para impedir colisiones concurrentes
  SELECT * INTO v_rifa FROM public.rifas WHERE id = v_venta.rifa_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Rifa asociada no encontrada.';
  END IF;

  SELECT array_agg(DISTINCT n ORDER BY n) INTO v_unique_numeros FROM unnest(p_numeros) AS n;
  v_cantidad := COALESCE(array_length(v_unique_numeros, 1), 0);
  IF v_cantidad <= 0 THEN
    RAISE EXCEPTION 'La venta debe conservar al menos un número. Si deseas liberar todos los números, usa la opción Liberar o Eliminar.';
  END IF;

  FOREACH v_num IN ARRAY v_unique_numeros LOOP
    IF v_num < 0 OR v_num >= v_rifa.total_numeros THEN
      RAISE EXCEPTION 'El número % está fuera del rango permitido (0 a %).', v_num, v_rifa.total_numeros - 1;
    END IF;
  END LOOP;

  -- Verificar conflictos únicamente contra OTRAS ventas de la misma rifa
  SELECT array_agg(numero ORDER BY numero) INTO v_conflictos
  FROM public.numeros_vendidos
  WHERE rifa_id = v_venta.rifa_id
    AND venta_id <> p_venta_id
    AND numero = ANY(v_unique_numeros);

  IF v_conflictos IS NOT NULL AND array_length(v_conflictos, 1) > 0 THEN
    RAISE EXCEPTION 'Los siguientes números ya pertenecen a otro comprador: %', array_to_string(v_conflictos, ', ');
  END IF;

  -- Quitar los números que ya no forman parte de esta venta
  DELETE FROM public.numeros_vendidos
  WHERE venta_id = p_venta_id
    AND NOT (numero = ANY(v_unique_numeros));

  -- Agregar los números nuevos
  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero)
  SELECT v_venta.rifa_id, p_venta_id, n
  FROM unnest(v_unique_numeros) AS n
  WHERE NOT EXISTS (
    SELECT 1 FROM public.numeros_vendidos nv
    WHERE nv.venta_id = p_venta_id AND nv.numero = n
  );

  v_monto := ROUND((v_cantidad * v_rifa.precio_boleto)::numeric, 2);

  UPDATE public.ventas
  SET
    nombre_comprador = trim(p_nombre_comprador),
    telefono = COALESCE(trim(p_telefono), ''),
    cantidad_numeros = v_cantidad,
    monto_total = v_monto,
    estado_pago = p_estado_pago,
    notas = NULLIF(trim(COALESCE(p_notas, '')), '')
  WHERE id = p_venta_id;

  RETURN jsonb_build_object(
    'venta_id', p_venta_id,
    'numeros', to_jsonb(v_unique_numeros),
    'cantidad_numeros', v_cantidad,
    'monto_total', v_monto
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.actualizar_venta_completa(uuid, text, text, integer[], text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.actualizar_venta_completa(uuid, text, text, integer[], text, text) TO authenticated;

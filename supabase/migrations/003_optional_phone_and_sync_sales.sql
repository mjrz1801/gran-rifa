-- ============================================================================
-- MIGRACIÓN 003: TELÉFONO OPCIONAL, WHATSAPP DE RESERVAS Y SINCRONIZACIÓN
-- ============================================================================

-- 1. Permitir teléfono vacío en ventas (opcional cuando aún no se dispone del dato)
ALTER TABLE public.ventas
  DROP CONSTRAINT IF EXISTS ventas_telefono_check;

ALTER TABLE public.ventas
  ALTER COLUMN telefono SET DEFAULT '';

-- 2. Actualizar funciones RPC para aceptar teléfono opcional
CREATE OR REPLACE FUNCTION public.registrar_venta_manual(
  p_rifa_id uuid,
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
  v_rifa public.rifas%ROWTYPE;
  v_unique_numeros integer[];
  v_cantidad integer;
  v_monto numeric(10, 2);
  v_venta_id uuid;
  v_num integer;
  v_ocupados integer[];
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Acceso denegado: se requiere autenticación de administrador.';
  END IF;

  SELECT * INTO v_rifa FROM public.rifas WHERE id = p_rifa_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Rifa no encontrada.';
  END IF;

  SELECT array_agg(DISTINCT n ORDER BY n) INTO v_unique_numeros FROM unnest(p_numeros) AS n;
  v_cantidad := COALESCE(array_length(v_unique_numeros, 1), 0);
  IF v_cantidad <= 0 THEN
    RAISE EXCEPTION 'Debes seleccionar al menos un número válido.';
  END IF;

  FOREACH v_num IN ARRAY v_unique_numeros LOOP
    IF v_num < 0 OR v_num >= v_rifa.total_numeros THEN
      RAISE EXCEPTION 'El número % está fuera del rango permitido (0 a %).', v_num, v_rifa.total_numeros - 1;
    END IF;
  END LOOP;

  SELECT array_agg(numero ORDER BY numero) INTO v_ocupados
  FROM public.numeros_vendidos
  WHERE rifa_id = p_rifa_id AND numero = ANY(v_unique_numeros);

  IF v_ocupados IS NOT NULL AND array_length(v_ocupados, 1) > 0 THEN
    RAISE EXCEPTION 'Los siguientes números ya fueron vendidos: %', array_to_string(v_ocupados, ', ');
  END IF;

  v_monto := ROUND((v_cantidad * v_rifa.precio_boleto)::numeric, 2);

  INSERT INTO public.ventas (
    rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion, notas
  )
  VALUES (
    p_rifa_id, trim(p_nombre_comprador), COALESCE(trim(p_telefono), ''), v_cantidad, v_monto, p_estado_pago, 'manual', p_notas
  )
  RETURNING id INTO v_venta_id;

  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero)
  SELECT p_rifa_id, v_venta_id, n FROM unnest(v_unique_numeros) AS n;

  RETURN jsonb_build_object(
    'venta_id', v_venta_id,
    'numeros', to_jsonb(v_unique_numeros),
    'cantidad_numeros', v_cantidad,
    'monto_total', v_monto
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.registrar_venta_aleatoria(
  p_rifa_id uuid,
  p_nombre_comprador text,
  p_telefono text DEFAULT '',
  p_cantidad integer DEFAULT 1,
  p_estado_pago text DEFAULT 'pagado',
  p_notas text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_rifa public.rifas%ROWTYPE;
  v_seleccionados integer[];
  v_disponibles integer;
  v_monto numeric(10, 2);
  v_venta_id uuid;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Acceso denegado: se requiere autenticación de administrador.';
  END IF;

  IF p_cantidad IS NULL OR p_cantidad <= 0 THEN
    RAISE EXCEPTION 'La cantidad de números debe ser mayor que 0.';
  END IF;

  SELECT * INTO v_rifa FROM public.rifas WHERE id = p_rifa_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Rifa no encontrada.';
  END IF;

  WITH libres AS (
    SELECT gs AS numero FROM generate_series(0, v_rifa.total_numeros - 1) AS gs
    EXCEPT
    SELECT numero FROM public.numeros_vendidos WHERE rifa_id = p_rifa_id
  ),
  elegidos AS (
    SELECT numero FROM libres ORDER BY random() LIMIT p_cantidad
  )
  SELECT (SELECT count(*) FROM libres), (SELECT array_agg(numero ORDER BY numero) FROM elegidos)
  INTO v_disponibles, v_seleccionados;

  IF v_disponibles < p_cantidad OR v_seleccionados IS NULL OR array_length(v_seleccionados, 1) < p_cantidad THEN
    RAISE EXCEPTION 'No hay suficientes números disponibles. Solicitados: %, Disponibles: %.', p_cantidad, COALESCE(v_disponibles, 0);
  END IF;

  v_monto := ROUND((p_cantidad * v_rifa.precio_boleto)::numeric, 2);

  INSERT INTO public.ventas (
    rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion, notas
  )
  VALUES (
    p_rifa_id, trim(p_nombre_comprador), COALESCE(trim(p_telefono), ''), p_cantidad, v_monto, p_estado_pago, 'aleatorio', p_notas
  )
  RETURNING id INTO v_venta_id;

  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero)
  SELECT p_rifa_id, v_venta_id, n FROM unnest(v_seleccionados) AS n;

  RETURN jsonb_build_object(
    'venta_id', v_venta_id,
    'numeros', to_jsonb(v_seleccionados),
    'cantidad_numeros', p_cantidad,
    'monto_total', v_monto
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.registrar_venta_manual(uuid, text, text, integer[], text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_venta_manual(uuid, text, text, integer[], text, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.registrar_venta_aleatoria(uuid, text, text, integer, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_venta_aleatoria(uuid, text, text, integer, text, text) TO authenticated;

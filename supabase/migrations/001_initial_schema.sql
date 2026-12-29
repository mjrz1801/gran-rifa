-- ============================================================================
-- GRAN RIFA · LOTERÍA DEL NIÑO — ESQUEMA SUPABASE (PostgreSQL + RLS + RPC)
-- ============================================================================
-- Garantiza:
--   1. Integridad referencial y restricción UNIQUE (rifa_id, numero).
--   2. Row Level Security (RLS) + privilegios GRANT/REVOKE estrictos:
--      visitantes anónimos SOLO leen rifas y números ocupados; NUNCA tienen
--      acceso a nombres ni teléfonos en ventas ni a sorteos internos.
--   3. Funciones RPC SECURITY INVOKER con search_path fijo y bloqueo FOR UPDATE
--      para ventas manuales, ventas aleatorias y carga de datos de prueba.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLA: rifas
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rifas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  subtitulo text NOT NULL DEFAULT 'LOTERÍA DEL NIÑO',
  descripcion text NOT NULL DEFAULT '',
  imagen_url text NOT NULL DEFAULT '',
  precio_boleto numeric(10, 2) NOT NULL CHECK (precio_boleto > 0),
  moneda text NOT NULL DEFAULT '€',
  total_numeros integer NOT NULL CHECK (total_numeros >= 10 AND total_numeros <= 10000),
  fecha_sorteo timestamptz NOT NULL,
  whatsapp_contacto text NOT NULL DEFAULT '',
  organizador text NOT NULL DEFAULT 'Amigos del Fútbol',
  patrocinador text NOT NULL DEFAULT 'Sabores del Inka',
  regla_primer_premio text NOT NULL DEFAULT 'Las dos últimas cifras del primer premio',
  regla_segundo_premio text NOT NULL DEFAULT 'Las dos primeras cifras del segundo premio',
  activa boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. TABLA: ventas
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ventas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rifa_id uuid NOT NULL REFERENCES public.rifas(id) ON DELETE CASCADE,
  nombre_comprador text NOT NULL CHECK (char_length(trim(nombre_comprador)) > 0),
  telefono text NOT NULL CHECK (char_length(trim(telefono)) > 0),
  cantidad_numeros integer NOT NULL CHECK (cantidad_numeros > 0),
  monto_total numeric(10, 2) NOT NULL CHECK (monto_total >= 0),
  estado_pago text NOT NULL DEFAULT 'pagado' CHECK (estado_pago IN ('pagado', 'sin_confirmar', 'pendiente_pago')),
  modo_asignacion text NOT NULL DEFAULT 'manual' CHECK (modo_asignacion IN ('manual', 'aleatorio')),
  notas text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ventas_rifa_id ON public.ventas(rifa_id);
CREATE INDEX IF NOT EXISTS idx_ventas_created_at ON public.ventas(created_at DESC);

-- ----------------------------------------------------------------------------
-- 3. TABLA: numeros_vendidos
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.numeros_vendidos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rifa_id uuid NOT NULL REFERENCES public.rifas(id) ON DELETE CASCADE,
  venta_id uuid NOT NULL REFERENCES public.ventas(id) ON DELETE CASCADE,
  numero integer NOT NULL CHECK (numero >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unique_rifa_numero UNIQUE (rifa_id, numero)
);

CREATE INDEX IF NOT EXISTS idx_numeros_vendidos_rifa_id ON public.numeros_vendidos(rifa_id);
CREATE INDEX IF NOT EXISTS idx_numeros_vendidos_venta_id ON public.numeros_vendidos(venta_id);

-- ----------------------------------------------------------------------------
-- 4. TABLA: sorteos (Módulo Lotería del Niño)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sorteos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rifa_id uuid NOT NULL REFERENCES public.rifas(id) ON DELETE CASCADE,
  primer_premio_loteria text NOT NULL CHECK (primer_premio_loteria ~ '^[0-9]{5}$'),
  segundo_premio_loteria text NOT NULL CHECK (segundo_premio_loteria ~ '^[0-9]{5}$'),
  numero_ganador_1 integer NOT NULL CHECK (numero_ganador_1 >= 0),
  numero_ganador_2 integer NOT NULL CHECK (numero_ganador_2 >= 0),
  ganador_1_venta_id uuid REFERENCES public.ventas(id) ON DELETE SET NULL,
  ganador_2_venta_id uuid REFERENCES public.ventas(id) ON DELETE SET NULL,
  ganador_1_nombre text,
  ganador_2_nombre text,
  modo_generacion text NOT NULL DEFAULT 'oficial' CHECK (modo_generacion IN ('oficial', 'simulado')),
  notas text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sorteos_rifa_id ON public.sorteos(rifa_id);
CREATE INDEX IF NOT EXISTS idx_sorteos_ganador_1_venta_id ON public.sorteos(ganador_1_venta_id);
CREATE INDEX IF NOT EXISTS idx_sorteos_ganador_2_venta_id ON public.sorteos(ganador_2_venta_id);

-- Trigger para mantener updated_at en rifas (con search_path seguro)
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_rifas_updated_at ON public.rifas;
CREATE TRIGGER trg_rifas_updated_at
BEFORE UPDATE ON public.rifas
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 5. PRIVILEGIOS Y ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.rifas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ventas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.numeros_vendidos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sorteos ENABLE ROW LEVEL SECURITY;

-- Privilegios explícitos de menor privilegio para Data API
REVOKE ALL ON public.rifas FROM anon, authenticated;
REVOKE ALL ON public.numeros_vendidos FROM anon, authenticated;
REVOKE ALL ON public.ventas FROM anon, authenticated;
REVOKE ALL ON public.sorteos FROM anon, authenticated;

GRANT SELECT ON public.rifas TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.rifas TO authenticated;

GRANT SELECT ON public.numeros_vendidos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.numeros_vendidos TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ventas TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sorteos TO authenticated;

-- Limpiar políticas previas para idempotencia
DROP POLICY IF EXISTS "rifas_select_public" ON public.rifas;
DROP POLICY IF EXISTS "rifas_insert_admin" ON public.rifas;
DROP POLICY IF EXISTS "rifas_update_admin" ON public.rifas;
DROP POLICY IF EXISTS "rifas_delete_admin" ON public.rifas;

DROP POLICY IF EXISTS "numeros_vendidos_select_public" ON public.numeros_vendidos;
DROP POLICY IF EXISTS "numeros_vendidos_insert_admin" ON public.numeros_vendidos;
DROP POLICY IF EXISTS "numeros_vendidos_update_admin" ON public.numeros_vendidos;
DROP POLICY IF EXISTS "numeros_vendidos_delete_admin" ON public.numeros_vendidos;

DROP POLICY IF EXISTS "ventas_all_admin" ON public.ventas;
DROP POLICY IF EXISTS "ventas_select_admin" ON public.ventas;
DROP POLICY IF EXISTS "ventas_insert_admin" ON public.ventas;
DROP POLICY IF EXISTS "ventas_update_admin" ON public.ventas;
DROP POLICY IF EXISTS "ventas_delete_admin" ON public.ventas;

DROP POLICY IF EXISTS "sorteos_all_admin" ON public.sorteos;
DROP POLICY IF EXISTS "sorteos_select_admin" ON public.sorteos;
DROP POLICY IF EXISTS "sorteos_insert_admin" ON public.sorteos;
DROP POLICY IF EXISTS "sorteos_update_admin" ON public.sorteos;
DROP POLICY IF EXISTS "sorteos_delete_admin" ON public.sorteos;

-- RIFAS: Lectura pública, escritura solo administradores autenticados no anónimos
CREATE POLICY "rifas_select_public"
  ON public.rifas
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "rifas_insert_admin"
  ON public.rifas
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

CREATE POLICY "rifas_update_admin"
  ON public.rifas
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  )
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

CREATE POLICY "rifas_delete_admin"
  ON public.rifas
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

-- NUMEROS_VENDIDOS: Lectura pública (solo números ocupados, nunca datos de comprador)
CREATE POLICY "numeros_vendidos_select_public"
  ON public.numeros_vendidos
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "numeros_vendidos_insert_admin"
  ON public.numeros_vendidos
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

CREATE POLICY "numeros_vendidos_update_admin"
  ON public.numeros_vendidos
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  )
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

CREATE POLICY "numeros_vendidos_delete_admin"
  ON public.numeros_vendidos
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

-- VENTAS: Acceso TOTALMENTE RESTRINGIDO a administradores autenticados
CREATE POLICY "ventas_select_admin"
  ON public.ventas
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

CREATE POLICY "ventas_insert_admin"
  ON public.ventas
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

CREATE POLICY "ventas_update_admin"
  ON public.ventas
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  )
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

CREATE POLICY "ventas_delete_admin"
  ON public.ventas
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

-- SORTEOS: Gestión exclusiva de administradores autenticados
CREATE POLICY "sorteos_select_admin"
  ON public.sorteos
  FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

CREATE POLICY "sorteos_insert_admin"
  ON public.sorteos
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

CREATE POLICY "sorteos_update_admin"
  ON public.sorteos
  FOR UPDATE
  TO authenticated
  USING (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  )
  WITH CHECK (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

CREATE POLICY "sorteos_delete_admin"
  ON public.sorteos
  FOR DELETE
  TO authenticated
  USING (
    (SELECT auth.uid()) IS NOT NULL
    AND COALESCE(((SELECT auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
  );

-- ============================================================================
-- 6. FUNCIONES RPC ATÓMICAS (TRANSACCIONALES, SECURITY INVOKER, search_path='')
-- ============================================================================

-- 6.1 Registrar Venta Manual
CREATE OR REPLACE FUNCTION public.registrar_venta_manual(
  p_rifa_id uuid,
  p_nombre_comprador text,
  p_telefono text,
  p_numeros integer[],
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

  SELECT * INTO v_rifa
  FROM public.rifas
  WHERE id = p_rifa_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Rifa no encontrada.';
  END IF;

  SELECT array_agg(DISTINCT n ORDER BY n)
  INTO v_unique_numeros
  FROM unnest(p_numeros) AS n;

  v_cantidad := COALESCE(array_length(v_unique_numeros, 1), 0);
  IF v_cantidad <= 0 THEN
    RAISE EXCEPTION 'Debes seleccionar al menos un número válido.';
  END IF;

  FOREACH v_num IN ARRAY v_unique_numeros LOOP
    IF v_num < 0 OR v_num >= v_rifa.total_numeros THEN
      RAISE EXCEPTION 'El número % está fuera del rango permitido (0 a %).', v_num, v_rifa.total_numeros - 1;
    END IF;
  END LOOP;

  SELECT array_agg(numero ORDER BY numero)
  INTO v_ocupados
  FROM public.numeros_vendidos
  WHERE rifa_id = p_rifa_id
    AND numero = ANY(v_unique_numeros);

  IF v_ocupados IS NOT NULL AND array_length(v_ocupados, 1) > 0 THEN
    RAISE EXCEPTION 'Los siguientes números ya fueron vendidos: %', array_to_string(v_ocupados, ', ');
  END IF;

  v_monto := ROUND((v_cantidad * v_rifa.precio_boleto)::numeric, 2);

  INSERT INTO public.ventas (
    rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion, notas
  )
  VALUES (
    p_rifa_id, trim(p_nombre_comprador), trim(p_telefono), v_cantidad, v_monto, p_estado_pago, 'manual', p_notas
  )
  RETURNING id INTO v_venta_id;

  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero)
  SELECT p_rifa_id, v_venta_id, n
  FROM unnest(v_unique_numeros) AS n;

  RETURN jsonb_build_object(
    'venta_id', v_venta_id,
    'numeros', to_jsonb(v_unique_numeros),
    'cantidad_numeros', v_cantidad,
    'monto_total', v_monto
  );
END;
$$;

-- 6.2 Registrar Venta Aleatoria (selección atómica sin colisiones)
CREATE OR REPLACE FUNCTION public.registrar_venta_aleatoria(
  p_rifa_id uuid,
  p_nombre_comprador text,
  p_telefono text,
  p_cantidad integer,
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

  SELECT * INTO v_rifa
  FROM public.rifas
  WHERE id = p_rifa_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Rifa no encontrada.';
  END IF;

  WITH libres AS (
    SELECT gs AS numero
    FROM generate_series(0, v_rifa.total_numeros - 1) AS gs
    EXCEPT
    SELECT numero
    FROM public.numeros_vendidos
    WHERE rifa_id = p_rifa_id
  ),
  elegidos AS (
    SELECT numero
    FROM libres
    ORDER BY random()
    LIMIT p_cantidad
  )
  SELECT
    (SELECT count(*) FROM libres),
    (SELECT array_agg(numero ORDER BY numero) FROM elegidos)
  INTO v_disponibles, v_seleccionados;

  IF v_disponibles < p_cantidad OR v_seleccionados IS NULL OR array_length(v_seleccionados, 1) < p_cantidad THEN
    RAISE EXCEPTION 'No hay suficientes números disponibles. Solicitados: %, Disponibles: %.', p_cantidad, COALESCE(v_disponibles, 0);
  END IF;

  v_monto := ROUND((p_cantidad * v_rifa.precio_boleto)::numeric, 2);

  INSERT INTO public.ventas (
    rifa_id, nombre_comprador, telefono, cantidad_numeros, monto_total, estado_pago, modo_asignacion, notas
  )
  VALUES (
    p_rifa_id, trim(p_nombre_comprador), trim(p_telefono), p_cantidad, v_monto, p_estado_pago, 'aleatorio', p_notas
  )
  RETURNING id INTO v_venta_id;

  INSERT INTO public.numeros_vendidos (rifa_id, venta_id, numero)
  SELECT p_rifa_id, v_venta_id, n
  FROM unnest(v_seleccionados) AS n;

  RETURN jsonb_build_object(
    'venta_id', v_venta_id,
    'numeros', to_jsonb(v_seleccionados),
    'cantidad_numeros', p_cantidad,
    'monto_total', v_monto
  );
END;
$$;

-- 6.3 Cargar Datos de Prueba (solo si la tabla rifas está vacía)
CREATE OR REPLACE FUNCTION public.cargar_datos_prueba()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_count integer;
  v_rifa_id uuid;
  v_sale1 jsonb;
  v_sale2 jsonb;
  v_sale3 jsonb;
BEGIN
  IF (SELECT auth.uid()) IS NULL THEN
    RAISE EXCEPTION 'Acceso denegado: se requiere autenticación de administrador.';
  END IF;

  SELECT count(*) INTO v_count FROM public.rifas;
  IF v_count > 0 THEN
    RAISE EXCEPTION 'La base de datos ya contiene al menos una rifa registrada.';
  END IF;

  INSERT INTO public.rifas (
    titulo,
    subtitulo,
    descripcion,
    imagen_url,
    precio_boleto,
    moneda,
    total_numeros,
    fecha_sorteo,
    whatsapp_contacto,
    organizador,
    patrocinador,
    regla_primer_premio,
    regla_segundo_premio,
    activa
  )
  VALUES (
    '2 PARES DE ZAPATILLAS DE FÚTBOL PUMA',
    'LOTERÍA DEL NIÑO',
    'Participa en nuestra Gran Rifa de Lotería del Niño y llévate uno de los 2 pares de zapatillas de fútbol PUMA de última generación. Sorteo transparente vinculado a los premios oficiales de la Lotería del Niño.',
    './images/premio-zapatillas-puma.jpg',
    2.00,
    '€',
    100,
    '2027-01-06T12:00:00+01:00',
    '34600123456',
    'Amigos del Fútbol',
    'Sabores del Inka',
    'Las dos últimas cifras del primer premio',
    'Las dos primeras cifras del segundo premio',
    true
  )
  RETURNING id INTO v_rifa_id;

  -- Venta 1 (Manual)
  v_sale1 := public.registrar_venta_manual(
    v_rifa_id,
    'Mario',
    '+34 611 204 501',
    ARRAY[4, 6, 12, 16, 29],
    'pagado',
    'Venta inicial de prueba (Modo Manual)'
  );

  -- Venta 2 (Aleatoria)
  v_sale2 := public.registrar_venta_aleatoria(
    v_rifa_id,
    'Ricardo',
    '+34 622 308 910',
    6,
    'pagado',
    'Venta inicial de prueba (Modo Aleatorio)'
  );

  -- Venta 3 (Aleatoria - Sin confirmar)
  v_sale3 := public.registrar_venta_aleatoria(
    v_rifa_id,
    'Antonio',
    '+34 633 419 722',
    5,
    'sin_confirmar',
    'Venta inicial de prueba (Modo Aleatorio)'
  );

  RETURN jsonb_build_object(
    'rifa_id', v_rifa_id,
    'ventas_creadas', jsonb_build_array(v_sale1, v_sale2, v_sale3)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.registrar_venta_manual(uuid, text, text, integer[], text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_venta_manual(uuid, text, text, integer[], text, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.registrar_venta_aleatoria(uuid, text, text, integer, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_venta_aleatoria(uuid, text, text, integer, text, text) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.cargar_datos_prueba() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cargar_datos_prueba() TO authenticated;

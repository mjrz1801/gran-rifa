-- ============================================================================
-- MIGRACIÓN 002: LOGOS DE ORGANIZADOR Y PATROCINADOR EN public.rifas
-- ============================================================================

ALTER TABLE public.rifas
  ADD COLUMN IF NOT EXISTS organizador_logo_url text NOT NULL DEFAULT './images/logo-organiza.png',
  ADD COLUMN IF NOT EXISTS patrocinador_logo_url text NOT NULL DEFAULT './images/logo-patrocina.png';

UPDATE public.rifas
SET
  organizador_logo_url = COALESCE(NULLIF(organizador_logo_url, ''), './images/logo-organiza.png'),
  patrocinador_logo_url = COALESCE(NULLIF(patrocinador_logo_url, ''), './images/logo-patrocina.png');

-- Actualizar RPC cargar_datos_prueba para incluir ambos logos por defecto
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
    titulo, subtitulo, descripcion, imagen_url, precio_boleto, moneda,
    total_numeros, fecha_sorteo, whatsapp_contacto,
    organizador, organizador_logo_url,
    patrocinador, patrocinador_logo_url,
    regla_primer_premio, regla_segundo_premio, activa
  )
  VALUES (
    '2 PARES DE ZAPATILLAS DE FÚTBOL PUMA',
    'LOTERÍA DEL NIÑO',
    'Participa en nuestra Gran Rifa de Lotería del Niño y llévate uno de los 2 pares de zapatillas de fútbol PUMA de última generación. Sorteo transparente vinculado a los premios oficiales de la Lotería del Niño.',
    './images/premio-zapatillas-puma.jpg',
    2.00, '€', 100, '2027-01-06T12:00:00+01:00', '34600123456',
    'Amigos del Fútbol', './images/logo-organiza.png',
    'Sabores del Inka', './images/logo-patrocina.png',
    'Las dos últimas cifras del primer premio',
    'Las dos primeras cifras del segundo premio',
    true
  )
  RETURNING id INTO v_rifa_id;

  v_sale1 := public.registrar_venta_manual(v_rifa_id, 'Mario', '+34 611 204 501', ARRAY[4, 6, 12, 16, 29], 'pagado', 'Venta inicial de prueba (Modo Manual)');
  v_sale2 := public.registrar_venta_aleatoria(v_rifa_id, 'Ricardo', '+34 622 308 910', 6, 'pagado', 'Venta inicial de prueba (Modo Aleatorio)');
  v_sale3 := public.registrar_venta_aleatoria(v_rifa_id, 'Antonio', '+34 633 419 722', 5, 'sin_confirmar', 'Venta inicial de prueba (Modo Aleatorio)');

  RETURN jsonb_build_object('rifa_id', v_rifa_id, 'ventas_creadas', jsonb_build_array(v_sale1, v_sale2, v_sale3));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.cargar_datos_prueba() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cargar_datos_prueba() TO authenticated;

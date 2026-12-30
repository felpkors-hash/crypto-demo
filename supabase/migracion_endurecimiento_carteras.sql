-- Migración aditiva de endurecimiento para public.carteras
-- Ejecutar una sola vez en el SQL Editor de Supabase (proyecto EyesFX).
-- No borra ni modifica datos existentes. Solo agrega restricciones y un trigger.
-- Antes de ejecutar en producción, probar en staging.

-- 1. Restricción: version debe ser >= 1
ALTER TABLE public.carteras
  ADD CONSTRAINT carteras_version_check
  CHECK (version >= 1);

-- 2. Restricción: estado debe ser un objeto JSON válido
ALTER TABLE public.carteras
  ADD CONSTRAINT carteras_estado_objeto_check
  CHECK (jsonb_typeof(estado) = 'object');

-- 3. Restricción: tamaño máximo de estado (1 MB inicial)
-- Evita que un usuario guarde megabytes de JSON basura y sature almacenamiento/egress.
ALTER TABLE public.carteras
  ADD CONSTRAINT carteras_estado_tamaño_check
  CHECK (pg_column_size(estado) <= 1048576);

-- 4. Trigger: forzar version = OLD.version + 1 y updated_at = now() en cada UPDATE
-- Esto hace que el control optimista por versión sea autoritativo en el servidor,
-- impidiendo que un cliente envíe una versión arbitraria o salte actualizaciones.
CREATE OR REPLACE FUNCTION public.forzar_version_y_updated_at_carteras()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.version IS DISTINCT FROM OLD.version + 1 THEN
    RAISE EXCEPTION 'La versión debe incrementarse exactamente en 1 (OLD.version: %, NEW.version: %).', OLD.version, NEW.version;
  END IF;

  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_forzar_version_y_updated_at_carteras ON public.carteras;

CREATE TRIGGER trigger_forzar_version_y_updated_at_carteras
  BEFORE UPDATE ON public.carteras
  FOR EACH ROW
  EXECUTE FUNCTION public.forzar_version_y_updated_at_carteras();

-- Nota: las políticas RLS existentes ("ver mi cartera", "crear mi cartera",
-- "actualizar mi cartera") ya aíslan por auth.uid() = user_id y se mantienen sin cambios.
-- Este trigger no afecta a INSERT (la versión inicial se establece en 1 por defecto
-- y updated_at con now() por defecto en la tabla).

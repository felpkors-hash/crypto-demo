import type { SupabaseClient } from '@supabase/supabase-js'
import {
  normalizarRegistroRemoto,
  serializarEstadoCartera,
} from './almacenCarteraRemota'
import type {
  CodigoErrorRemoto,
  RepositorioCarteraRemota,
} from './almacenCarteraRemota'

const TABLA_CARTERAS = 'carteras'
const COLUMNAS_CARTERA = 'user_id, estado, version, updated_at'

type ErrorPostgrestMinimo = {
  code?: string
  message?: string
  status?: number
}

export function clasificarErrorSupabase(
  error: ErrorPostgrestMinimo,
): CodigoErrorRemoto {
  const codigo = error.code ?? ''
  const mensaje = (error.message ?? '').toLowerCase()

  if (codigo === '23505') {
    return 'YA_EXISTE'
  }

  if (
    codigo === '42501' ||
    codigo === 'PGRST301' ||
    error.status === 401 ||
    error.status === 403 ||
    mensaje.includes('jwt') ||
    mensaje.includes('not authenticated') ||
    mensaje.includes('permission denied')
  ) {
    return 'NO_AUTORIZADO'
  }

  if (
    mensaje.includes('fetch') ||
    mensaje.includes('network') ||
    mensaje.includes('failed to fetch') ||
    mensaje.includes('timeout') ||
    error.status === 0
  ) {
    return 'ERROR_RED'
  }

  return 'ERROR_DESCONOCIDO'
}

export function crearRepositorioSupabase(
  cliente: SupabaseClient,
  ahoraIso: () => string = () => new Date().toISOString(),
): RepositorioCarteraRemota {
  return {
    async cargar(userId) {
      try {
        const { data, error } = await cliente
          .from(TABLA_CARTERAS)
          .select(COLUMNAS_CARTERA)
          .eq('user_id', userId)
          .maybeSingle()

        if (error) {
          return {
            ok: false,
            error: clasificarErrorSupabase(error),
            mensaje: error.message,
          }
        }

        if (data === null) {
          return { ok: true, valor: null }
        }

        const registro = normalizarRegistroRemoto(data)

        if (!registro) {
          return {
            ok: false,
            error: 'DATOS_INVALIDOS',
            mensaje: 'Los datos guardados en la nube no tienen un formato válido.',
          }
        }

        return { ok: true, valor: registro }
      } catch (error) {
        return {
          ok: false,
          error: 'ERROR_RED',
          mensaje: error instanceof Error ? error.message : 'Error de conexión.',
        }
      }
    },

    async crear(userId, estado) {
      try {
        const { data, error } = await cliente
          .from(TABLA_CARTERAS)
          .insert({
            user_id: userId,
            estado: serializarEstadoCartera(estado),
            version: 1,
            updated_at: ahoraIso(),
          })
          .select(COLUMNAS_CARTERA)
          .single()

        if (error) {
          return {
            ok: false,
            error: clasificarErrorSupabase(error),
            mensaje: error.message,
          }
        }

        const registro = normalizarRegistroRemoto(data)

        if (!registro) {
          return {
            ok: false,
            error: 'DATOS_INVALIDOS',
            mensaje: 'La respuesta del servidor no tiene un formato válido.',
          }
        }

        return { ok: true, valor: registro }
      } catch (error) {
        return {
          ok: false,
          error: 'ERROR_RED',
          mensaje: error instanceof Error ? error.message : 'Error de conexión.',
        }
      }
    },

    async guardar(userId, estado, versionEsperada) {
      try {
        const { data, error } = await cliente
          .from(TABLA_CARTERAS)
          .update({
            estado: serializarEstadoCartera(estado),
            version: versionEsperada + 1,
            updated_at: ahoraIso(),
          })
          .eq('user_id', userId)
          .eq('version', versionEsperada)
          .select(COLUMNAS_CARTERA)
          .maybeSingle()

        if (error) {
          return {
            ok: false,
            error: clasificarErrorSupabase(error),
            mensaje: error.message,
          }
        }

        if (data === null) {
          return {
            ok: false,
            error: 'CONFLICTO_VERSION',
            mensaje:
              'La cartera fue modificada desde otro dispositivo.',
          }
        }

        const registro = normalizarRegistroRemoto(data)

        if (!registro) {
          return {
            ok: false,
            error: 'DATOS_INVALIDOS',
            mensaje: 'La respuesta del servidor no tiene un formato válido.',
          }
        }

        return { ok: true, valor: registro }
      } catch (error) {
        return {
          ok: false,
          error: 'ERROR_RED',
          mensaje: error instanceof Error ? error.message : 'Error de conexión.',
        }
      }
    },
  }
}

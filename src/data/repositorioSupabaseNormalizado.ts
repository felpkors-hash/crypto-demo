import type { SupabaseClient } from '@supabase/supabase-js'
import {
  normalizarRegistroRemoto,
  serializarEstadoCartera,
} from './almacenCarteraRemota'
import type {
  CodigoErrorRemoto,
  RegistroCarteraRemota,
  RepositorioCarteraRemota,
  ResultadoRemoto,
} from './almacenCarteraRemota'

const TABLA_CARTERAS = 'carteras'
const COLUMNAS_CARTERA = 'user_id, estado, version, updated_at'

type ErrorPostgrestMinimo = {
  code?: string
  message?: string
  status?: number
}

function clasificarErrorSupabase(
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

function resultadoError(
  error: CodigoErrorRemoto,
  mensaje?: string,
): ResultadoRemoto<never> {
  return { ok: false, error, mensaje }
}

export function crearRepositorioSupabaseNormalizado(
  cliente: SupabaseClient,
): RepositorioCarteraRemota {
  async function cargarInterno(
    userId: string,
  ): Promise<{ ok: true; valor: RegistroCarteraRemota } | { ok: false; error: CodigoErrorRemoto; mensaje?: string } | null> {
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
        return null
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
    } catch {
      return {
        ok: false,
        error: 'ERROR_RED',
        mensaje: 'Error de conexión.',
      }
    }
  }

  return {
    async cargar(userId) {
      const resultado = await cargarInterno(userId)

      if (resultado === null) {
        return { ok: true, valor: null }
      }

      if (!resultado.ok) {
        return resultadoError(resultado.error, resultado.mensaje)
      }

      return { ok: true, valor: resultado.valor }
    },

    async crear(userId, estado) {
      try {
        const { error } = await cliente.rpc('crear_cartera', {
          p_user_id: userId,
          p_saldo: (estado.cartera.saldo ?? 0),
        })

        if (error) {
          return resultadoError(
            clasificarErrorSupabase(error),
            error.message,
          )
        }

        const cargado = await cargarInterno(userId)

        if (cargado === null) {
          return resultadoError(
            'DATOS_INVALIDOS',
            'No se pudo recuperar la cartera tras crearla.',
          )
        }

        if (!cargado.ok) {
          return resultadoError(cargado.error, cargado.mensaje)
        }

        return { ok: true, valor: cargado.valor }
      } catch {
        return resultadoError(
          'ERROR_RED',
          'Error de conexión.',
        )
      }
    },

    async guardar(userId, estado, versionEsperada) {
      try {
        const estadoSerializado = serializarEstadoCartera(estado)

        const { data, error } = await cliente.rpc(
          'guardar_cartera_normalizada',
          {
            p_user_id: userId,
            p_estado: estadoSerializado,
            p_version_esperada: versionEsperada,
          },
        )

        if (error) {
          return resultadoError(
            clasificarErrorSupabase(error),
            error.message,
          )
        }

        if (!data || data.length === 0) {
          return resultadoError(
            'CONFLICTO_VERSION',
            'La cartera fue modificada desde otro dispositivo.',
          )
        }

        const fila = data[0]
        const registro: RegistroCarteraRemota = {
          userId: fila.user_id,
          estado:
            normalizarRegistroRemoto({
              user_id: fila.user_id,
              estado: fila.estado,
              version: fila.version,
              updated_at: fila.updated_at,
            })?.estado ?? estado,
          version: fila.version,
          updatedAt: fila.updated_at,
        }

        return { ok: true, valor: registro }
      } catch {
        return resultadoError(
          'ERROR_RED',
          'Error de conexión.',
        )
      }
    },
  }
}

import {
  VERSION_CARTERA_UNIFICADA,
  normalizarEstadoUnificado,
} from './almacenCarteraUnificada'
import type { EstadoCartera } from './carteraUnificada'

export type CodigoErrorRemoto =
  | 'ERROR_RED'
  | 'CONFLICTO_VERSION'
  | 'YA_EXISTE'
  | 'DATOS_INVALIDOS'
  | 'NO_AUTORIZADO'
  | 'ERROR_DESCONOCIDO'

export type ResultadoRemoto<T> =
  | { ok: true; valor: T }
  | { ok: false; error: CodigoErrorRemoto; mensaje?: string }

export type EstadoCarteraSerializado = {
  version: number
  cartera: EstadoCartera['cartera']
  posiciones: EstadoCartera['posiciones']
  operaciones: EstadoCartera['operaciones']
  operacionesApalancadas: EstadoCartera['operacionesApalancadas']
}

export type RegistroCarteraRemota = {
  userId: string
  estado: EstadoCartera
  version: number
  updatedAt: string
}

export type RepositorioCarteraRemota = {
  cargar: (
    userId: string,
  ) => Promise<ResultadoRemoto<RegistroCarteraRemota | null>>
  crear: (
    userId: string,
    estado: EstadoCartera,
  ) => Promise<ResultadoRemoto<RegistroCarteraRemota>>
  guardar: (
    userId: string,
    estado: EstadoCartera,
    versionEsperada: number,
  ) => Promise<ResultadoRemoto<RegistroCarteraRemota>>
}

export function serializarEstadoCartera(
  estado: EstadoCartera,
): EstadoCarteraSerializado {
  return {
    version: VERSION_CARTERA_UNIFICADA,
    cartera: estado.cartera,
    posiciones: estado.posiciones,
    operaciones: estado.operaciones,
    operacionesApalancadas: estado.operacionesApalancadas,
  }
}

export function deserializarEstadoCartera(
  crudo: unknown,
): EstadoCartera | null {
  return normalizarEstadoUnificado(crudo)
}

export function esVersionValida(valor: unknown): valor is number {
  return (
    typeof valor === 'number' &&
    Number.isInteger(valor) &&
    valor >= 1
  )
}

export function normalizarRegistroRemoto(
  fila: unknown,
): RegistroCarteraRemota | null {
  if (typeof fila !== 'object' || fila === null || Array.isArray(fila)) {
    return null
  }

  const registro = fila as Record<string, unknown>
  const userId = registro.user_id
  const version = registro.version
  const updatedAt = registro.updated_at

  if (
    typeof userId !== 'string' ||
    userId.trim() === '' ||
    !esVersionValida(version) ||
    typeof updatedAt !== 'string' ||
    updatedAt.trim() === ''
  ) {
    return null
  }

  const estado = deserializarEstadoCartera(registro.estado)

  if (!estado) {
    return null
  }

  return {
    userId,
    estado,
    version,
    updatedAt,
  }
}

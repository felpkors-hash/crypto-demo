import { CLAVE_ALMACEN_CARTERA } from './almacenCartera'
import type {
  CodigoErrorRemoto,
  RegistroCarteraRemota,
  RepositorioCarteraRemota,
} from './almacenCarteraRemota'
import {
  CLAVE_ALMACEN_CARTERA_UNIFICADA,
  obtenerAlmacenLocal,
} from './almacenCarteraUnificada'
import { SALDO_INICIAL_USDT } from './carteraSpot'
import { liquidarConMarkPrice } from './carteraUnificada'
import type {
  CodigoErrorUnificada,
  EstadoCartera,
  OperacionLiquidacion,
} from './carteraUnificada'
import type { BloqueoOperacion } from './precios'
import type { PrecioEnVivo } from './tipos'

export type DecisionPrimerInicio =
  | { accion: 'usar-nube'; registro: RegistroCarteraRemota }
  | { accion: 'confirmar-migracion'; estadoLocal: EstadoCartera }
  | { accion: 'crear-inicial' }

export type ErrorOperacionRemota<E = CodigoErrorUnificada> =
  | { origen: 'negocio'; error: E }
  | { origen: 'remoto'; error: CodigoErrorRemoto; mensaje?: string }

export type ResultadoOperacionRemota<T, E = CodigoErrorUnificada> =
  | { ok: true; registro: RegistroCarteraRemota; valor: T }
  | {
      ok: false
      error: ErrorOperacionRemota<E>
      registroActual: RegistroCarteraRemota | null
    }

export type ResultadoLiquidacionRemota = {
  registro: RegistroCarteraRemota
  liquidadas: OperacionLiquidacion[]
  bloqueo: BloqueoOperacion | null
  guardado: boolean
  conflicto: boolean
  error: CodigoErrorRemoto | null
}

export function tieneDatosCartera(estado: EstadoCartera): boolean {
  return (
    estado.cartera.saldo !== SALDO_INICIAL_USDT ||
    estado.cartera.activos.length > 0 ||
    estado.posiciones.length > 0 ||
    estado.operaciones.length > 0 ||
    estado.operacionesApalancadas.length > 0
  )
}

export function resolverPrimerInicio(
  registroRemoto: RegistroCarteraRemota | null,
  estadoLocal: EstadoCartera | null,
): DecisionPrimerInicio {
  if (registroRemoto !== null) {
    return { accion: 'usar-nube', registro: registroRemoto }
  }

  if (estadoLocal !== null && tieneDatosCartera(estadoLocal)) {
    return { accion: 'confirmar-migracion', estadoLocal }
  }

  return { accion: 'crear-inicial' }
}

export function limpiarAlmacenLocalSesion(
  almacen: Storage | null = obtenerAlmacenLocal(),
): void {
  if (!almacen) {
    return
  }

  try {
    almacen.removeItem(CLAVE_ALMACEN_CARTERA_UNIFICADA)
  } catch {
    // Si el almacenamiento está bloqueado, el estado en memoria igual se limpia.
  }

  try {
    almacen.removeItem(CLAVE_ALMACEN_CARTERA)
  } catch {
    // Si el almacenamiento está bloqueado, el estado en memoria igual se limpia.
  }
}

export async function ejecutarOperacionRemota<T, E = CodigoErrorUnificada>(
  repositorio: RepositorioCarteraRemota,
  registroActual: RegistroCarteraRemota,
  mutar: (
    estadoVigente: EstadoCartera,
  ) =>
    | { ok: true; estado: EstadoCartera; valor: T }
    | { ok: false; error: E },
): Promise<ResultadoOperacionRemota<T, E>> {
  const resultado = mutar(registroActual.estado)

  if (!resultado.ok) {
    return {
      ok: false,
      error: { origen: 'negocio', error: resultado.error },
      registroActual,
    }
  }

  const guardado = await repositorio.guardar(
    registroActual.userId,
    resultado.estado,
    registroActual.version,
  )

  if (guardado.ok) {
    return {
      ok: true,
      registro: guardado.valor,
      valor: resultado.valor,
    }
  }

  if (guardado.error === 'CONFLICTO_VERSION') {
    const recarga = await repositorio.cargar(registroActual.userId)
    return {
      ok: false,
      error: {
        origen: 'remoto',
        error: 'CONFLICTO_VERSION',
        mensaje:
          'Tu cartera cambió en otro dispositivo. Ya la actualizamos antes de continuar.',
      },
      registroActual: recarga.ok ? recarga.valor : null,
    }
  }

  return {
    ok: false,
    error: {
      origen: 'remoto',
      error: guardado.error,
      mensaje: guardado.mensaje,
    },
    registroActual: null,
  }
}

export async function ejecutarLiquidacionRemota(
  repositorio: RepositorioCarteraRemota,
  registroActual: RegistroCarteraRemota,
  simbolo: string,
  mark: PrecioEnVivo,
  ahora: number,
): Promise<ResultadoLiquidacionRemota> {
  const evaluacion = liquidarConMarkPrice(
    registroActual.estado,
    simbolo,
    mark,
    ahora,
  )

  if (evaluacion.liquidadas.length === 0) {
    return {
      registro: registroActual,
      liquidadas: [],
      bloqueo: evaluacion.bloqueo,
      guardado: true,
      conflicto: false,
      error: null,
    }
  }

  const guardado = await repositorio.guardar(
    registroActual.userId,
    evaluacion.estado,
    registroActual.version,
  )

  if (guardado.ok) {
    return {
      registro: guardado.valor,
      liquidadas: evaluacion.liquidadas,
      bloqueo: null,
      guardado: true,
      conflicto: false,
      error: null,
    }
  }

  if (guardado.error === 'CONFLICTO_VERSION') {
    const recarga = await repositorio.cargar(registroActual.userId)
    return {
      registro: recarga.ok && recarga.valor !== null ? recarga.valor : registroActual,
      liquidadas: [],
      bloqueo: null,
      guardado: false,
      conflicto: true,
      error: 'CONFLICTO_VERSION',
    }
  }

  return {
    registro: registroActual,
    liquidadas: [],
    bloqueo: null,
    guardado: false,
    conflicto: false,
    error: guardado.error,
  }
}

export function crearColaAsincrona() {
  let cadena: Promise<void> = Promise.resolve()

  return function encolar<T>(tarea: () => Promise<T>): Promise<T> {
    const resultado = cadena.then(tarea, tarea)
    cadena = resultado.then(
      () => undefined,
      () => undefined,
    )
    return resultado
  }
}

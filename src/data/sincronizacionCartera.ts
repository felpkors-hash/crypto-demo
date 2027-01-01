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

const SALDO_INICIAL_USDT_ANTERIOR = 500

export type DecisionPrimerInicio =
  | { accion: 'usar-nube'; registro: RegistroCarteraRemota }
  | { accion: 'confirmar-migracion'; estadoLocal: EstadoCartera }
  | { accion: 'crear-inicial' }

export type ErrorOperacionRemota<E = CodigoErrorUnificada> =
  | { origen: 'negocio'; error: E }
  | {
      origen: 'remoto'
      error: CodigoErrorRemoto | 'RESULTADO_INCIERTO'
      mensaje?: string
    }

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
  resultadoIncierto: boolean
  error: CodigoErrorRemoto | null
}

let secuenciaIdOperacion = 0

export function crearContadorSesion() {
  let actual = 0
  let usuarioId: string | null = null

  return {
    obtener: () => actual,
    actualizarUsuario: (siguienteUsuarioId: string | null) => {
      if (usuarioId === siguienteUsuarioId) {
        return false
      }

      usuarioId = siguienteUsuarioId
      actual += 1
      return true
    },
    esVigente: (sesion: number) => actual === sesion,
  }
}

function asignarIdsOperacionesNuevas(
  anterior: EstadoCartera,
  siguiente: EstadoCartera,
): EstadoCartera {
  const operaciones = siguiente.operaciones.map((operacion, indice) => {
    if (indice < anterior.operaciones.length || operacion.id) {
      return operacion
    }

    return { ...operacion, id: crearIdOperacion(operacion.timestamp) }
  })
  const operacionesApalancadas = siguiente.operacionesApalancadas.map(
    (operacion, indice) => {
      if (
        indice < anterior.operacionesApalancadas.length ||
        operacion.id
      ) {
        return operacion
      }

      return { ...operacion, id: crearIdOperacion(operacion.timestamp) }
    },
  )

  return { ...siguiente, operaciones, operacionesApalancadas }
}

function crearIdOperacion(timestamp: number): string {
  secuenciaIdOperacion += 1
  const aleatorio =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${timestamp}-${secuenciaIdOperacion}`

  return `op-${aleatorio}`
}

export function tieneDatosCartera(estado: EstadoCartera): boolean {
  const saldoInicial =
    estado.cartera.saldo === SALDO_INICIAL_USDT ||
    estado.cartera.saldo === SALDO_INICIAL_USDT_ANTERIOR

  return (
    !saldoInicial ||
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

  const estadoGuardado = asignarIdsOperacionesNuevas(
    registroActual.estado,
    resultado.estado,
  )

  const guardado = await repositorio.guardar(
    registroActual.userId,
    estadoGuardado,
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

  if (guardado.error === 'ERROR_RED') {
    const recarga = await repositorio.cargar(registroActual.userId)
    if (!recarga.ok) {
      return {
        ok: false,
        error: {
          origen: 'remoto',
          error: 'RESULTADO_INCIERTO',
          mensaje:
            'No se pudo confirmar si la operación se guardó. Recarga la cartera antes de volver a operar.',
        },
        registroActual: null,
      }
    }

    if (
      recarga.valor !== null &&
      operacionesNuevasPersistidas(
        registroActual.estado,
        estadoGuardado,
        recarga.valor.estado,
      )
    ) {
      return {
        ok: true,
        registro: recarga.valor,
        valor: resultado.valor,
      }
    }

    return {
      ok: false,
      error: {
        origen: 'remoto',
        error: 'ERROR_RED',
        mensaje: guardado.mensaje,
      },
      registroActual: recarga.valor,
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

function identidadOperacion(operacion: unknown): string {
  if (
    typeof operacion === 'object' &&
    operacion !== null &&
    'id' in operacion &&
    typeof operacion.id === 'string'
  ) {
    return operacion.id
  }

  if (
    typeof operacion === 'object' &&
    operacion !== null &&
    'tipo' in operacion &&
    'timestamp' in operacion &&
    'posicion' in operacion &&
    typeof operacion.posicion === 'object' &&
    operacion.posicion !== null &&
    'id' in operacion.posicion
  ) {
    return `${String(operacion.tipo)}:${String(operacion.timestamp)}:${String(operacion.posicion.id)}`
  }

  return JSON.stringify(operacion) ?? String(operacion)
}

function operacionesNuevasPersistidas(
  anterior: EstadoCartera,
  esperado: EstadoCartera,
  remoto: EstadoCartera,
): boolean {
  const nuevas = [
    ...esperado.operaciones.slice(anterior.operaciones.length),
    ...esperado.operacionesApalancadas.slice(
      anterior.operacionesApalancadas.length,
    ),
  ]
  const guardadas = [
    ...remoto.operaciones,
    ...remoto.operacionesApalancadas,
  ]

  return (
    nuevas.length > 0 &&
    nuevas.every((nueva) => {
      const identidad = identidadOperacion(nueva)
      return guardadas.some(
        (guardada) => identidadOperacion(guardada) === identidad,
      )
    })
  )
}

export async function ejecutarLiquidacionRemota(
  repositorio: RepositorioCarteraRemota,
  registroActual: RegistroCarteraRemota,
  simbolo: string,
  mark: PrecioEnVivo,
  ahora: number,
  evaluar: (
    estado: EstadoCartera,
  ) => {
    estado: EstadoCartera
    liquidadas: OperacionLiquidacion[]
    bloqueo: BloqueoOperacion | null
  } = (estado) => liquidarConMarkPrice(estado, simbolo, mark, ahora),
): Promise<ResultadoLiquidacionRemota> {
  const evaluacion = evaluar(registroActual.estado)

  if (evaluacion.liquidadas.length === 0) {
    return {
      registro: registroActual,
      liquidadas: [],
      bloqueo: evaluacion.bloqueo,
      guardado: true,
      conflicto: false,
      resultadoIncierto: false,
      error: null,
    }
  }

  const estadoGuardado = asignarIdsOperacionesNuevas(
    registroActual.estado,
    evaluacion.estado,
  )
  const nuevasLiquidaciones = estadoGuardado.operacionesApalancadas
    .slice(registroActual.estado.operacionesApalancadas.length)
    .filter((operacion) => operacion.tipo === 'liquidacion')

  const guardado = await repositorio.guardar(
    registroActual.userId,
    estadoGuardado,
    registroActual.version,
  )

  if (guardado.ok) {
    return {
      registro: guardado.valor,
      liquidadas: nuevasLiquidaciones,
      bloqueo: null,
      guardado: true,
      conflicto: false,
      resultadoIncierto: false,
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
      resultadoIncierto: false,
      error: 'CONFLICTO_VERSION',
    }
  }

  if (guardado.error === 'ERROR_RED') {
    const recarga = await repositorio.cargar(registroActual.userId)
    if (!recarga.ok) {
      return {
        registro: registroActual,
        liquidadas: [],
        bloqueo: null,
        guardado: false,
        conflicto: false,
        resultadoIncierto: true,
        error: 'ERROR_RED',
      }
    }

    if (recarga.valor !== null) {
      const identidadesEsperadas = new Set(nuevasLiquidaciones.map(identidadOperacion))
      const identidadesGuardadas = new Set(
        recarga.valor.estado.operacionesApalancadas.map(identidadOperacion),
      )
      if (
        [...identidadesEsperadas].every((identidad) =>
          identidadesGuardadas.has(identidad),
        )
      ) {
        return {
          registro: recarga.valor,
          liquidadas: nuevasLiquidaciones,
          bloqueo: null,
          guardado: true,
          conflicto: false,
          resultadoIncierto: false,
          error: null,
        }
      }
    }

    return {
      registro: recarga.valor ?? registroActual,
      liquidadas: [],
      bloqueo: null,
      guardado: false,
      conflicto: false,
      resultadoIncierto: false,
      error: 'ERROR_RED',
    }
  }

  return {
    registro: registroActual,
    liquidadas: [],
    bloqueo: null,
    guardado: false,
    conflicto: false,
    resultadoIncierto: false,
    error: guardado.error,
  }
}

export async function ejecutarLiquidacionCatchUpRemota(
  repositorio: RepositorioCarteraRemota,
  registroActual: RegistroCarteraRemota,
  liquidacion: OperacionLiquidacion,
): Promise<ResultadoLiquidacionRemota> {
  const evaluador = (estado: EstadoCartera) => {
    if (
      estado.operacionesApalancadas.some(
        (operacion) =>
          operacion.tipo === 'liquidacion' &&
          operacion.posicion.id === liquidacion.posicion.id,
      )
    ) {
      return { estado, liquidadas: [], bloqueo: null }
    }

    if (!estado.posiciones.some((p) => p.id === liquidacion.posicion.id)) {
      return { estado, liquidadas: [], bloqueo: null }
    }

    return {
      estado: {
        ...estado,
        cartera: {
          saldo: estado.cartera.saldo,
          activos: estado.cartera.activos.map((activo) => ({ ...activo })),
        },
        posiciones: estado.posiciones
          .filter((posicion) => posicion.id !== liquidacion.posicion.id)
          .map((posicion) => ({ ...posicion })),
        operacionesApalancadas: [
          ...estado.operacionesApalancadas,
          liquidacion,
        ],
      },
      liquidadas: [liquidacion],
      bloqueo: null,
    }
  }

  return ejecutarLiquidacionRemota(
    repositorio,
    registroActual,
    liquidacion.posicion.simbolo,
    {
      precio: liquidacion.precioMark,
      actualizadoEn: liquidacion.timestamp,
      estado: 'conectado',
      intentosReconexion: 0,
    },
    liquidacion.timestamp,
    evaluador,
  )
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

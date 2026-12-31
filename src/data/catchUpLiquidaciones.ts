import { SIMBOLOS_ACTIVOS } from './activos'
import type { SimboloActivo } from './activos'
import {
  CONFIG_POR_DEFECTO,
  liquidarPosicion,
  precioLiquidacion,
} from '../engine'
import type { Posicion } from '../engine'
import type { EstadoCartera, OperacionLiquidacion } from './carteraUnificada'
import type { MarkPriceVela } from './binance'
import {
  guardarCarteraUnificada,
} from './almacenCarteraUnificada'

function obtenerAlmacenLocal(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null
  }
}

export type OpcionesCatchUp = {
  /** Función para obtener velas históricas de mark price de un símbolo. */
  obtenerVelasMark: (
    simbolo: SimboloActivo,
    startTime: number,
    endTime: number,
  ) => Promise<MarkPriceVela[]>
  /** Timestamp actual (ms). */
  ahora: number
  /** Si es true, persiste cada liquidación en localStorage inmediatamente. */
  persistir?: boolean
  /** Almacenamiento local (por defecto localStorage del navegador). */
  almacen?: Storage | null
  /** Persiste una liquidación en la fuente de verdad configurada. */
  persistirLiquidacion?: (
    liquidacion: OperacionLiquidacion,
  ) => Promise<boolean>
}

export type ResultadoCatchUp = {
  estado: EstadoCartera
  liquidadas: OperacionLiquidacion[]
  errores: string[]
  completado: boolean
}

const INTERVALO_VELA_MS = 60_000
const LIMITE_VELAS_PETICION = 1500
const MAX_ITERACIONES_PAGINACION = 100

/**
 * Obtiene velas históricas de mark price de Binance USDⓈ-M Futures.
 * Maneja paginación automática si hay más de 1500 velas.
 */
export async function obtenerVelasMarkHistoricas(
  simbolo: SimboloActivo,
  startTime: number,
  endTime: number,
): Promise<MarkPriceVela[]> {
  const { urlMarkPriceKlines, parsearMarkPriceKlines } = await import('./binance')

  const todas: MarkPriceVela[] = []
  let startTimeActual = startTime
  let iteraciones = 0

  while (startTimeActual < endTime && iteraciones < MAX_ITERACIONES_PAGINACION) {
    iteraciones += 1
    const url = urlMarkPriceKlines(
      simbolo,
      '1m',
      startTimeActual,
      endTime,
      LIMITE_VELAS_PETICION,
    )
    const respuesta = await fetch(url)

    if (!respuesta.ok) {
      throw new Error(
        `Error ${respuesta.status} obteniendo velas mark price de ${simbolo}`,
      )
    }

    const datos = await respuesta.json()
    const velas = parsearMarkPriceKlines(datos)

    if (velas.length === 0) {
      break
    }

    todas.push(...velas)

    const ultimaVela = velas[velas.length - 1]
    if (ultimaVela.openTime >= endTime - INTERVALO_VELA_MS) {
      break
    }

    startTimeActual = ultimaVela.openTime + INTERVALO_VELA_MS
  }

  return todas
}

/**
 * Evalúa una posición individual contra una vela de mark price.
 * Devuelve el precio mark adverso si hay cruce de liquidación, o null.
 */
function evaluarPosicionContraVela(
  posicion: Posicion,
  vela: MarkPriceVela,
): { liquida: boolean; precioMark: number } | null {
  const precioLiq = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)

  if (posicion.lado === 'long' && vela.low <= precioLiq) {
    return { liquida: true, precioMark: vela.low }
  }

  if (posicion.lado === 'short' && vela.high >= precioLiq) {
    return { liquida: true, precioMark: vela.high }
  }

  return null
}

/**
 * Verifica si ya existe una liquidación registrada para esta posición.
 */
function yaExisteLiquidacion(
  estado: EstadoCartera,
  posicionId: string,
): boolean {
  return estado.operacionesApalancadas.some(
    (op) => op.tipo === 'liquidacion' && op.posicion.id === posicionId,
  )
}

/**
 * Liquida una posición individual y construye la OperacionLiquidacion.
 * No persiste; el llamador se encarga de guardar.
 */
function liquidarPosicionIndividual(
  estado: EstadoCartera,
  posicion: Posicion,
  precioMark: number,
  timestamp: number,
): { estado: EstadoCartera; liquidadas: OperacionLiquidacion[] } {
  if (yaExisteLiquidacion(estado, posicion.id)) {
    return { estado, liquidadas: [] }
  }

  const resultado = liquidarPosicion(posicion, timestamp)
  if (!resultado.ok) {
    return { estado, liquidadas: [] }
  }

  const liquidacion: OperacionLiquidacion = {
    tipo: 'liquidacion',
    timestamp,
    posicion: { ...posicion },
    precioMark,
    precioLiquidacion: precioLiquidacion(posicion, CONFIG_POR_DEFECTO),
    resultado: resultado.valor,
    origen: 'automatica',
  }

  return {
    estado: {
      ...estado,
      cartera: {
        saldo: estado.cartera.saldo,
        activos: estado.cartera.activos.map((a) => ({ ...a })),
      },
      posiciones: estado.posiciones
        .filter((p) => p.id !== posicion.id)
        .map((p) => ({ ...p })),
      operacionesApalancadas: [
        ...estado.operacionesApalancadas,
        liquidacion,
      ],
    },
    liquidadas: [liquidacion],
  }
}

/**
 * Ejecuta el catch-up de liquidaciones con la app cerrada.
 *
 * Para cada posición abierta, obtiene velas históricas de mark price desde
 * su apertura hasta ahora y evalúa cronológicamente si el precio extremo
 * (low en Long, high en Short) cruzó el precio de liquidación.
 *
 * Liquidaciones detectadas se registran con origen 'automatica' y el cierre
 * de la vela detectora como timestamp aproximado.
 */
export async function ejecutarCatchUpLiquidaciones(
  estadoInicial: EstadoCartera,
  opciones: OpcionesCatchUp,
): Promise<ResultadoCatchUp> {
  const {
    obtenerVelasMark,
    ahora,
    persistir = true,
    almacen = null,
  } = opciones

  const almacenLocal = opciones.persistirLiquidacion
    ? null
    : almacen ?? obtenerAlmacenLocal()

  let estadoActual = estadoInicial
  const todasLiquidadas: OperacionLiquidacion[] = []
  const errores: string[] = []

  const posicionesAbiertas = [...estadoInicial.posiciones]

  if (posicionesAbiertas.length === 0) {
    return {
      estado: estadoActual,
      liquidadas: [],
      errores: [],
      completado: true,
    }
  }

  // Agrupar posiciones por símbolo y encontrar la apertura más antigua por símbolo
  const aperturasPorSimbolo = new Map<SimboloActivo, number>()
  const posicionesPorSimbolo = new Map<SimboloActivo, Posicion[]>()
  for (const simbolo of SIMBOLOS_ACTIVOS) {
    posicionesPorSimbolo.set(simbolo, [])
  }

  for (const posicion of posicionesAbiertas) {
    const simbolo = posicion.simbolo as SimboloActivo
    const aperturasPrevias = posicionesPorSimbolo.get(simbolo) ?? []
    aperturasPrevias.push(posicion)
    posicionesPorSimbolo.set(simbolo, aperturasPrevias)

    const aperturaExistente = aperturasPorSimbolo.get(simbolo)
    if (aperturaExistente === undefined || posicion.timestamp < aperturaExistente) {
      aperturasPorSimbolo.set(simbolo, posicion.timestamp)
    }
  }

  // Para cada símbolo con posiciones, obtener velas y evaluar
  for (const simboloRaw of aperturasPorSimbolo.keys()) {
    const simbolo = simboloRaw as SimboloActivo
    const startTime = aperturasPorSimbolo.get(simbolo)!
    const endTime = ahora

    let velas: MarkPriceVela[]
    try {
      velas = await obtenerVelasMark(simbolo, startTime, endTime)
    } catch (error) {
      errores.push(
        `No se pudieron obtener velas mark price de ${simbolo}: ${error instanceof Error ? error.message : String(error)}`,
      )
      continue
    }

    if (velas.length === 0) {
      continue
    }

    // Ordenar velas cronológicamente (ya vienen ordenadas del parser, pero asegurar)
    velas.sort((a, b) => a.openTime - b.openTime)

    // Excluir la vela que aún estaba en curso en endTime
    const velasCerradas = velas.filter((v) => v.closeTime <= endTime)

    // Para cada vela cerrada, evaluar posiciones aún abiertas de este símbolo
    for (const vela of velasCerradas) {
      const posicionesDelSimbolo = posicionesPorSimbolo.get(simbolo) ?? []
      const posicionesAunAbiertas = posicionesDelSimbolo.filter(
        (p) =>
          estadoActual.posiciones.some((pa) => pa.id === p.id) &&
          !yaExisteLiquidacion(estadoActual, p.id),
      )

      if (posicionesAunAbiertas.length === 0) {
        break
      }

      for (const posicion of posicionesAunAbiertas) {
        if (vela.openTime < posicion.timestamp) {
          continue
        }

        const evaluacion = evaluarPosicionContraVela(posicion, vela)

        if (!evaluacion?.liquida) {
          continue
        }

        const resultadoLiquidacion = liquidarPosicionIndividual(
          estadoActual,
          posicion,
          evaluacion.precioMark,
          vela.closeTime,
        )

        if (resultadoLiquidacion.liquidadas.length > 0) {
          let guardado = true
          if (persistir) {
            const liquidacion = resultadoLiquidacion.liquidadas[0]
            guardado = opciones.persistirLiquidacion
              ? await opciones.persistirLiquidacion(liquidacion)
              : guardarCarteraUnificada(
                  resultadoLiquidacion.estado,
                  almacenLocal,
                )
          }

          if (!guardado) {
            errores.push(
              `No se pudo persistir la liquidación de ${posicion.id}`,
            )
            continue
          }

          estadoActual = resultadoLiquidacion.estado
          todasLiquidadas.push(...resultadoLiquidacion.liquidadas)
        }
      }
    }
  }

  const completado = errores.length === 0

  return {
    estado: estadoActual,
    liquidadas: todasLiquidadas,
    errores,
    completado,
  }
}

/**
 * Versión local del catch-up que guarda después de cada liquidación.
 */
export async function ejecutarCatchUpLiquidacionesPersistida(
  estadoEnMemoria: EstadoCartera,
  opciones: OpcionesCatchUp,
): Promise<ResultadoCatchUp> {
  const almacen = opciones.almacen ?? obtenerAlmacenLocal()
  return ejecutarCatchUpLiquidaciones(estadoEnMemoria, {
    ...opciones,
    almacen,
    persistir: true,
  })
}

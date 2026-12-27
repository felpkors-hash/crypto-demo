import { CONFIG_POR_DEFECTO } from '../engine'
import type { Posicion, ResultadoCierre, ResultadoLiquidacion } from '../engine'
import {
  CLAVE_ALMACEN_CARTERA,
  esNoNegativo,
  esNumeroFinito,
  esObjeto,
  esPositivo,
  esTextoNoVacio,
  esTimestampValido,
  normalizarCartera,
  normalizarOperacion,
  normalizarEstadoGuardado,
} from './almacenCartera'
import { crearEstadoCarteraInicial, liquidarConMarkPrice } from './carteraUnificada'
import type {
  CodigoErrorUnificada,
  EstadoCartera,
  OperacionApalancada,
  OperacionLiquidacion,
} from './carteraUnificada'
import type { EstadoCarteraSpot } from './carteraSpot'
import type { PrecioEnVivo } from './tipos'

export const CLAVE_ALMACEN_CARTERA_UNIFICADA = 'crypto-demo:cartera:v2'

export const VERSION_CARTERA_UNIFICADA = 2

type EstadoGuardado = {
  version: number
  cartera: EstadoCartera['cartera']
  posiciones: Posicion[]
  operaciones: EstadoCartera['operaciones']
  operacionesApalancadas: OperacionApalancada[]
}

export type ResultadoMutacionCartera<T, E = CodigoErrorUnificada> =
  | { ok: true; estado: EstadoCartera; valor: T; guardado: boolean }
  | { ok: false; error: E }

function normalizarPosicion(valor: unknown): Posicion | null {
  if (!esObjeto(valor)) {
    return null
  }

  const {
    id,
    simbolo,
    lado,
    entryPrice,
    margin,
    leverage,
    quantity,
    openFee,
    tipoOrden,
    timestamp,
  } = valor

  if (
    !esTextoNoVacio(id) ||
    !esTextoNoVacio(simbolo) ||
    (lado !== 'long' && lado !== 'short') ||
    !esPositivo(entryPrice) ||
    !esPositivo(margin) ||
    !esNumeroFinito(leverage) ||
    leverage < 1 ||
    leverage > CONFIG_POR_DEFECTO.maxLeverage ||
    !esPositivo(quantity) ||
    !esNoNegativo(openFee) ||
    (tipoOrden !== 'maker' && tipoOrden !== 'taker') ||
    !esTimestampValido(timestamp)
  ) {
    return null
  }

  return {
    id,
    simbolo,
    lado,
    entryPrice,
    margin,
    leverage,
    quantity,
    openFee,
    tipoOrden,
    timestamp,
  }
}

function normalizarResultadoCierre(
  valor: unknown,
): ResultadoCierre | null {
  if (!esObjeto(valor)) {
    return null
  }

  const {
    posicionId,
    timestamp,
    precio,
    tipoOrden,
    pnlBruto,
    closeFee,
    montoDevuelto,
    pnlNeto,
  } = valor

  if (
    !esTextoNoVacio(posicionId) ||
    !esTimestampValido(timestamp) ||
    !esPositivo(precio) ||
    (tipoOrden !== 'maker' && tipoOrden !== 'taker') ||
    !esNumeroFinito(pnlBruto) ||
    !esNoNegativo(closeFee) ||
    !esNoNegativo(montoDevuelto) ||
    !esNumeroFinito(pnlNeto)
  ) {
    return null
  }

  return {
    posicionId,
    timestamp,
    precio,
    tipoOrden,
    pnlBruto,
    closeFee,
    montoDevuelto,
    pnlNeto,
  }
}

function normalizarResultadoLiquidacion(
  valor: unknown,
): ResultadoLiquidacion | null {
  if (!esObjeto(valor)) {
    return null
  }

  const { posicionId, timestamp, montoDevuelto, pnlNeto } = valor

  if (
    !esTextoNoVacio(posicionId) ||
    !esTimestampValido(timestamp) ||
    !esNoNegativo(montoDevuelto) ||
    !esNumeroFinito(pnlNeto)
  ) {
    return null
  }

  return { posicionId, timestamp, montoDevuelto, pnlNeto }
}

function normalizarOperacionApalancada(
  valor: unknown,
): OperacionApalancada | null {
  if (!esObjeto(valor)) {
    return null
  }

  const { tipo, timestamp } = valor
  const id = valor.id

  if (
    !esTimestampValido(timestamp) ||
    (id !== undefined && !esTextoNoVacio(id))
  ) {
    return null
  }

  const identidad = id === undefined ? {} : { id }
  const posicion = normalizarPosicion(valor.posicion)

  if (!posicion) {
    return null
  }

  if (tipo === 'apertura') {
    return { ...identidad, tipo, timestamp, posicion }
  }

  if (tipo === 'cierre') {
    const resultado = normalizarResultadoCierre(valor.resultado)

    if (!resultado || resultado.posicionId !== posicion.id) {
      return null
    }

    return { ...identidad, tipo, timestamp, posicion, resultado }
  }

  if (tipo === 'cierre-parcial') {
    const fraccion = valor.fraccion
    const resultado = normalizarResultadoCierre(valor.resultado)
    const posicionRestante = normalizarPosicion(valor.posicionRestante)

    if (
      !esNumeroFinito(fraccion) ||
      fraccion <= 0 ||
      fraccion >= 1 ||
      !resultado ||
      resultado.posicionId !== posicion.id ||
      !posicionRestante ||
      posicionRestante.id !== posicion.id
    ) {
      return null
    }

    return {
      ...identidad,
      tipo,
      timestamp,
      posicion,
      fraccion,
      resultado,
      posicionRestante,
    }
  }

  if (tipo === 'liquidacion') {
    const precioMark = valor.precioMark
    const precioLiq = valor.precioLiquidacion
    const resultado = normalizarResultadoLiquidacion(valor.resultado)
    const origen = valor.origen

    if (
      !esPositivo(precioMark) ||
      !esNoNegativo(precioLiq) ||
      !resultado ||
      resultado.posicionId !== posicion.id ||
      (origen !== 'automatica' && origen !== 'intento-cierre')
    ) {
      return null
    }

    const operacion: OperacionLiquidacion = {
      ...identidad,
      tipo,
      timestamp,
      posicion,
      precioMark,
      precioLiquidacion: precioLiq,
      resultado,
      origen,
    }

    return operacion
  }

  return null
}

export function normalizarEstadoUnificado(
  valor: unknown,
): EstadoCartera | null {
  if (
    !esObjeto(valor) ||
    valor.version !== VERSION_CARTERA_UNIFICADA
  ) {
    return null
  }

  const cartera = normalizarCartera(valor.cartera)

  if (
    !cartera ||
    !Array.isArray(valor.posiciones) ||
    !Array.isArray(valor.operaciones) ||
    !Array.isArray(valor.operacionesApalancadas)
  ) {
    return null
  }

  const posiciones: Posicion[] = []
  const idsPosiciones = new Set<string>()

  for (const item of valor.posiciones) {
    const posicion = normalizarPosicion(item)

    if (!posicion || idsPosiciones.has(posicion.id)) {
      return null
    }

    idsPosiciones.add(posicion.id)
    posiciones.push(posicion)
  }

  const operaciones: EstadoCartera['operaciones'] = []

  for (const item of valor.operaciones) {
    const operacion = normalizarOperacion(item)

    if (!operacion) {
      return null
    }

    operaciones.push(operacion)
  }

  const operacionesApalancadas: OperacionApalancada[] = []

  for (const item of valor.operacionesApalancadas) {
    const operacion = normalizarOperacionApalancada(item)

    if (!operacion) {
      return null
    }

    operacionesApalancadas.push(operacion)
  }

  return {
    cartera,
    posiciones,
    operaciones,
    operacionesApalancadas,
  }
}

function obtenerAlmacenLocal(): Storage | null {
  try {
    if (typeof window === 'undefined') {
      return null
    }

    return window.localStorage
  } catch {
    return null
  }
}

export { obtenerAlmacenLocal }

function leerEstadoSpotAntiguo(almacen: Storage): EstadoCarteraSpot | null {
  try {
    const crudo = almacen.getItem(CLAVE_ALMACEN_CARTERA)

    if (crudo === null || crudo === '') {
      return null
    }

    const datos: unknown = JSON.parse(crudo)

    return normalizarEstadoGuardado(datos)
  } catch {
    return null
  }
}

function intentarMigrarDesdeSpot(almacen: Storage): EstadoCartera | null {
  const antiguo = leerEstadoSpotAntiguo(almacen)

  if (!antiguo) {
    return null
  }

  const migrado: EstadoCartera = {
    cartera: {
      saldo: antiguo.cartera.saldo,
      activos: antiguo.cartera.activos.map((activo) => ({ ...activo })),
    },
    posiciones: [],
    operaciones: antiguo.operaciones.map((operacion) => ({ ...operacion })),
    operacionesApalancadas: [],
  }

  const guardado = guardarCarteraUnificada(migrado, almacen)

  if (guardado) {
    try {
      almacen.removeItem(CLAVE_ALMACEN_CARTERA)
    } catch {
      // El formato nuevo ya está guardado; el antiguo se ignora.
    }
  }

  return migrado
}

export function cargarCarteraUnificada(
  almacen: Storage | null = obtenerAlmacenLocal(),
): EstadoCartera {
  if (!almacen) {
    return crearEstadoCarteraInicial()
  }

  try {
    const crudo = almacen.getItem(CLAVE_ALMACEN_CARTERA_UNIFICADA)

    if (crudo !== null && crudo !== '') {
      try {
        const datos: unknown = JSON.parse(crudo)
        const estado = normalizarEstadoUnificado(datos)

        if (estado) {
          return estado
        }
      } catch {
        // Formato nuevo dañado: se intenta recuperar el formato antiguo.
      }
    }

    const migrado = intentarMigrarDesdeSpot(almacen)

    if (migrado) {
      return migrado
    }
  } catch {
    return crearEstadoCarteraInicial()
  }

  return crearEstadoCarteraInicial()
}

export function guardarCarteraUnificada(
  estado: EstadoCartera,
  almacen: Storage | null = obtenerAlmacenLocal(),
): boolean {
  if (!almacen) {
    return false
  }

  const datos: EstadoGuardado = {
    version: VERSION_CARTERA_UNIFICADA,
    cartera: estado.cartera,
    posiciones: estado.posiciones,
    operaciones: estado.operaciones,
    operacionesApalancadas: estado.operacionesApalancadas,
  }

  try {
    almacen.setItem(
      CLAVE_ALMACEN_CARTERA_UNIFICADA,
      JSON.stringify(datos),
    )
    return true
  } catch {
    return false
  }
}

export function leerEstadoVigente(
  almacen: Storage | null,
  respaldo: EstadoCartera,
): EstadoCartera {
  if (!almacen) {
    return respaldo
  }

  try {
    almacen.getItem(CLAVE_ALMACEN_CARTERA_UNIFICADA)
  } catch {
    return respaldo
  }

  return cargarCarteraUnificada(almacen)
}

export function ejecutarMutacionCartera<T, E = CodigoErrorUnificada>(
  estadoEnMemoria: EstadoCartera,
  mutar: (
    estadoVigente: EstadoCartera,
  ) =>
    | { ok: true; estado: EstadoCartera; valor: T }
    | { ok: false; error: E },
  almacen: Storage | null = obtenerAlmacenLocal(),
): ResultadoMutacionCartera<T, E> {
  const vigente = leerEstadoVigente(almacen, estadoEnMemoria)
  const resultado = mutar(vigente)

  if (!resultado.ok) {
    return resultado
  }

  const guardado = guardarCarteraUnificada(resultado.estado, almacen)

  return {
    ok: true,
    estado: resultado.estado,
    valor: resultado.valor,
    guardado,
  }
}

export function liquidarAutomaticamentePersistida(
  estadoEnMemoria: EstadoCartera,
  simbolo: string,
  mark: PrecioEnVivo,
  ahora: number,
  almacen: Storage | null = obtenerAlmacenLocal(),
): {
  estado: EstadoCartera
  liquidadas: OperacionLiquidacion[]
  bloqueo: ReturnType<typeof liquidarConMarkPrice>['bloqueo']
  guardado: boolean
} {
  const vigente = leerEstadoVigente(almacen, estadoEnMemoria)
  const resultado = liquidarConMarkPrice(vigente, simbolo, mark, ahora)
  const guardado =
    resultado.liquidadas.length > 0
      ? guardarCarteraUnificada(resultado.estado, almacen)
      : true

  return {
    ...resultado,
    guardado,
  }
}

export function reiniciarAlmacenCartera(
  almacen: Storage | null = obtenerAlmacenLocal(),
): boolean {
  if (!almacen) {
    return false
  }

  const guardado = guardarCarteraUnificada(
    crearEstadoCarteraInicial(),
    almacen,
  )

  if (!guardado) {
    return false
  }

  try {
    almacen.removeItem(CLAVE_ALMACEN_CARTERA)
  } catch {
    // El estado inicial guardado tiene prioridad sobre la clave antigua.
  }

  return true
}

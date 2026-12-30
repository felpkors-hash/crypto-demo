import {
  SIMBOLO,
  SIMBOLOS_ACTIVOS,
  SIMBOLOS_FUTUROS,
  esSimboloActivo,
} from './activos'
import type { SimboloActivo } from './activos'
import type { IntervaloVela, Vela } from './tipos'

export { SIMBOLO } from './activos'

export const LIMITE_VELAS = 500
export const INTERVALOS_VELA: readonly IntervaloVela[] = [
  '1m',
  '15m',
  '1h',
  '1d',
]

export const URL_KLINES_REST = 'https://api.binance.com/api/v3/klines'

export const URL_MARK_PRICE_KLINES = 'https://fapi.binance.com/fapi/v1/markPriceKlines'

export function urlStreamsSpot(
  simbolos: readonly string[] = SIMBOLOS_ACTIVOS,
): string {
  const streams = simbolos
    .map((simbolo) => `${simbolo.toLowerCase()}@ticker`)
    .join('/')

  return `wss://stream.binance.com:9443/stream?streams=${streams}`
}

export function urlStreamsMark(
  simbolos: readonly string[] = SIMBOLOS_FUTUROS,
): string {
  const streams = simbolos
    .map((simbolo) => `${simbolo.toLowerCase()}@markPrice@1s`)
    .join('/')

  return `wss://fstream.binance.com/market/stream?streams=${streams}`
}

export const URL_WS_SPOT_COMBINADO = urlStreamsSpot()
export const URL_WS_MARK_COMBINADO = urlStreamsMark()

export function urlKlines(
  intervalo: IntervaloVela,
  limite: number = LIMITE_VELAS,
  simbolo: SimboloActivo = SIMBOLO,
): string {
  const parametros = new URLSearchParams({
    symbol: simbolo,
    interval: intervalo,
    limit: String(limite),
  })

  return `${URL_KLINES_REST}?${parametros.toString()}`
}

export function urlKlineWs(
  intervalo: IntervaloVela,
  simbolo: SimboloActivo = SIMBOLO,
): string {
  return `wss://stream.binance.com:9443/ws/${simbolo.toLowerCase()}@kline_${intervalo}`
}

export type MarkPriceVela = {
  openTime: number
  closeTime: number
  high: number
  low: number
}

export function urlMarkPriceKlines(
  simbolo: SimboloActivo,
  intervalo: IntervaloVela = '1m',
  startTime?: number,
  endTime?: number,
  limite: number = 1500,
): string {
  const parametros = new URLSearchParams({
    symbol: simbolo,
    interval: intervalo,
    limit: String(limite),
  })

  if (startTime !== undefined) {
    parametros.set('startTime', String(startTime))
  }

  if (endTime !== undefined) {
    parametros.set('endTime', String(endTime))
  }

  return `${URL_MARK_PRICE_KLINES}?${parametros.toString()}`
}

export function parsearMarkPriceKlines(datos: unknown): MarkPriceVela[] {
  if (!Array.isArray(datos)) {
    return []
  }

  const filas: unknown[] = datos
  const porTiempo = new Map<number, MarkPriceVela>()

  for (const fila of filas) {
    if (!Array.isArray(fila) || fila.length < 7) {
      continue
    }

    const openTime = aNumero(fila[0])
    const high = aPrecio(fila[2])
    const low = aPrecio(fila[3])
    const closeTime = aNumero(fila[6])

    if (
      openTime === null ||
      high === null ||
      low === null ||
      closeTime === null
    ) {
      continue
    }

    if (openTime <= 0 || closeTime <= 0 || high <= 0 || low <= 0) {
      continue
    }

    if (closeTime < openTime) {
      continue
    }

    porTiempo.set(openTime, { openTime, closeTime, high, low })
  }

  return [...porTiempo.values()].sort((a, b) => a.openTime - b.openTime)
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null
}

function aNumero(valor: unknown): number | null {
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? valor : null
  }

  if (typeof valor === 'string' && valor.trim() !== '') {
    const numero = Number(valor)
    return Number.isFinite(numero) ? numero : null
  }

  return null
}

function aPrecio(valor: unknown): number | null {
  const numero = aNumero(valor)
  return numero !== null && numero > 0 ? numero : null
}

function cargaDeMensaje(datos: unknown): Record<string, unknown> | null {
  if (!esObjeto(datos)) {
    return null
  }

  if (esObjeto(datos.data)) {
    return datos.data
  }

  return datos
}

export function parsearKlines(datos: unknown): Vela[] {
  if (!Array.isArray(datos)) {
    return []
  }

  const filas: unknown[] = datos
  const porTiempo = new Map<number, Vela>()

  for (const fila of filas) {
    if (!Array.isArray(fila) || fila.length < 5) {
      continue
    }

    const tiempoMs = aNumero(fila[0])
    const open = aPrecio(fila[1])
    const high = aPrecio(fila[2])
    const low = aPrecio(fila[3])
    const close = aPrecio(fila[4])

    if (
      tiempoMs === null ||
      tiempoMs <= 0 ||
      open === null ||
      high === null ||
      low === null ||
      close === null
    ) {
      continue
    }

    const time = Math.floor(tiempoMs / 1000)

    if (!Number.isFinite(time) || time <= 0) {
      continue
    }

    porTiempo.set(time, { time, open, high, low, close })
  }

  return [...porTiempo.values()].sort((a, b) => a.time - b.time)
}

export function parsearMensajeKline(
  datos: unknown,
  simbolo: SimboloActivo = SIMBOLO,
): Vela | null {
  const carga = cargaDeMensaje(datos)

  if (!carga || carga.e !== 'kline' || !esObjeto(carga.k)) {
    return null
  }

  if (typeof carga.s === 'string' && carga.s !== simbolo) {
    return null
  }

  const k = carga.k
  const tiempoMs = aNumero(k.t)
  const open = aPrecio(k.o)
  const high = aPrecio(k.h)
  const low = aPrecio(k.l)
  const close = aPrecio(k.c)

  if (
    tiempoMs === null ||
    tiempoMs <= 0 ||
    open === null ||
    high === null ||
    low === null ||
    close === null
  ) {
    return null
  }

  const time = Math.floor(tiempoMs / 1000)

  if (!Number.isFinite(time) || time <= 0) {
    return null
  }

  return { time, open, high, low, close }
}

export type PrecioActivoParseado = {
  simbolo: SimboloActivo
  precio: number
  cambio24h?: number | null
}

export function parsearPrecioSpotActivo(
  datos: unknown,
): PrecioActivoParseado | null {
  const carga = cargaDeMensaje(datos)

  if (!carga || !esSimboloActivo(carga.s)) {
    return null
  }

  const precio = aPrecio(carga.c)

  if (precio === null) {
    return null
  }

  const cambio24h = aNumero(carga.P)

  return {
    simbolo: carga.s,
    precio,
    ...(cambio24h !== null ? { cambio24h } : {}),
  }
}

export function parsearMarkPriceActivo(
  datos: unknown,
): PrecioActivoParseado | null {
  const carga = cargaDeMensaje(datos)

  if (
    !carga ||
    carga.e !== 'markPriceUpdate' ||
    !esSimboloActivo(carga.s)
  ) {
    return null
  }

  const precio = aPrecio(carga.p)

  if (precio === null) {
    return null
  }

  return { simbolo: carga.s, precio }
}

export function parsearPrecioSpot(
  datos: unknown,
  simbolo: SimboloActivo = SIMBOLO,
): number | null {
  const parseado = parsearPrecioSpotActivo(datos)

  return parseado?.simbolo === simbolo ? parseado.precio : null
}

export function parsearMarkPrice(
  datos: unknown,
  simbolo: SimboloActivo = SIMBOLO,
): number | null {
  const parseado = parsearMarkPriceActivo(datos)

  return parseado?.simbolo === simbolo ? parseado.precio : null
}

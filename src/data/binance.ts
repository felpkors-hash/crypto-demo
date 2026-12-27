import type { IntervaloVela, Vela } from './tipos'

export const SIMBOLO = 'BTCUSDT'
export const LIMITE_VELAS = 500
export const INTERVALOS_VELA: readonly IntervaloVela[] = [
  '1m',
  '15m',
  '1h',
  '1d',
]

export const URL_KLINES_REST = 'https://api.binance.com/api/v3/klines'
export const URL_WS_SPOT_TICKER =
  'wss://stream.binance.com:9443/ws/btcusdt@ticker'
export const URL_WS_MARK_PRICE =
  'wss://fstream.binance.com/market/ws/btcusdt@markPrice@1s'

export function urlKlines(
  intervalo: IntervaloVela,
  limite: number = LIMITE_VELAS,
): string {
  const parametros = new URLSearchParams({
    symbol: SIMBOLO,
    interval: intervalo,
    limit: String(limite),
  })

  return `${URL_KLINES_REST}?${parametros.toString()}`
}

export function urlKlineWs(intervalo: IntervaloVela): string {
  return `wss://stream.binance.com:9443/ws/btcusdt@kline_${intervalo}`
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

export function parsearMensajeKline(datos: unknown): Vela | null {
  const carga = cargaDeMensaje(datos)

  if (!carga || carga.e !== 'kline' || !esObjeto(carga.k)) {
    return null
  }

  if (typeof carga.s === 'string' && carga.s !== SIMBOLO) {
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

export function parsearPrecioSpot(datos: unknown): number | null {
  const carga = cargaDeMensaje(datos)

  if (!carga) {
    return null
  }

  if (typeof carga.s === 'string' && carga.s !== SIMBOLO) {
    return null
  }

  return aPrecio(carga.c)
}

export function parsearMarkPrice(datos: unknown): number | null {
  const carga = cargaDeMensaje(datos)

  if (!carga || carga.e !== 'markPriceUpdate') {
    return null
  }

  if (typeof carga.s === 'string' && carga.s !== SIMBOLO) {
    return null
  }

  return aPrecio(carga.p)
}

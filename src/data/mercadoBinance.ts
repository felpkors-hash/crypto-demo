import type {
  EstadoPrecioMercado,
  PrecioMercado,
} from './tiposMercado'
import type { ActivoCatalogo } from './activos'

export const BINANCE_SPOT_REST = 'https://api.binance.com'
export const BINANCE_FUTURES_REST = 'https://fapi.binance.com'

export const ENDPOINT_EXCHANGE_INFO_SPOT = '/api/v3/exchangeInfo'
export const ENDPOINT_TICKER_24HR_SPOT = '/api/v3/ticker/24hr'
export const ENDPOINT_TICKER_PRICE_FUTURES = '/fapi/v1/ticker/price'

export const CACHE_TTL_PRECIOS_MS = 5_000
export const CACHE_TTL_EXCHANGE_INFO_MS = 60 * 60 * 1000
export const INTENTOS_MAXIMOS = 3
export const RETRASO_INICIAL_MS = 1_000

export type ResultadoMercado = {
  precios: Record<string, PrecioMercado>
  estado: 'listo' | 'error' | 'cargando'
  error: string | null
}

function ahoraMs(): number {
  return Date.now()
}

function dormir(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null
}

function aNumeroSeguro(valor: unknown): number | null {
  if (typeof valor === 'number') {
    return Number.isFinite(valor) ? valor : null
  }
  if (typeof valor === 'string' && valor.trim() !== '') {
    const numero = Number(valor)
    return Number.isFinite(numero) ? numero : null
  }
  return null
}

function aPrecioPositivo(valor: unknown): number | null {
  const numero = aNumeroSeguro(valor)
  return numero !== null && numero > 0 ? numero : null
}

/**
 * Cliente ligero y con caché para los endpoints públicos de Binance.
 * No requiere autenticación ni claves secretas.
 */
export class ClienteMercadoBinance {
  private cachePrecios = new Map<
    string,
    { datos: Record<string, PrecioMercado>; expiraEn: number }
  >()
  private cacheExchangeInfo = new Map<
    string,
    { datos: Set<string>; expiraEn: number }
  >()
  private peticionesEnVuelo = new Map<string, Promise<unknown>>()

  private async obtenerJson<R>(
    url: string,
    claveCache: string | null,
    ttlMs: number,
  ): Promise<R> {
    const ahora = ahoraMs()

    if (claveCache !== null) {
      const cacheado = this.cachePrecios.get(claveCache)
      if (cacheado && ahora < cacheado.expiraEn) {
        return cacheado.datos as R
      }
    }

    const existente = this.peticionesEnVuelo.get(url)
    if (existente) {
      return existente as Promise<R>
    }

    const promesa = this.fetchConReintentos<R>(url)
    this.peticionesEnVuelo.set(url, promesa as Promise<unknown>)

    try {
      const resultado = await promesa
      if (claveCache !== null) {
        this.cachePrecios.set(claveCache, {
          datos: resultado as unknown as Record<string, PrecioMercado>,
          expiraEn: ahoraMs() + ttlMs,
        })
      }
      return resultado
    } finally {
      this.peticionesEnVuelo.delete(url)
    }
  }

  private async fetchConReintentos<R>(url: string): Promise<R> {
    let ultimoError: unknown = null

    for (let intento = 0; intento < INTENTOS_MAXIMOS; intento += 1) {
      try {
        const respuesta = await fetch(url, {
          headers: { Accept: 'application/json' },
        })

        if (!respuesta.ok) {
          // 429 / 418: límite de velocidad o IP bloqueada. Se reintentan con backoff.
          if (
            (respuesta.status === 429 || respuesta.status === 418) &&
            intento < INTENTOS_MAXIMOS - 1
          ) {
            await dormir(
              RETRASO_INICIAL_MS * 2 ** intento + Math.floor(Math.random() * 300),
            )
            continue
          }
          throw new Error(
            `Error de Binance HTTP ${respuesta.status} para ${url}`,
          )
        }

        const datos: unknown = await respuesta.json()
        return datos as R
      } catch (error) {
        ultimoError = error

        if (intento < INTENTOS_MAXIMOS - 1) {
          await dormir(
            RETRASO_INICIAL_MS * 2 ** intento + Math.floor(Math.random() * 300),
          )
        }
      }
    }

    throw ultimoError
  }

  /**
   * Valida qué símbolos de la app existen como pares de trading en Binance Spot.
   * Se consulta exchangeInfo y se guarda en caché durante 1 hora.
   */
  async obtenerSimbolosSoportadosSpot(): Promise<Set<string>> {
    const ahora = ahoraMs()
    const cacheado = this.cacheExchangeInfo.get(ENDPOINT_EXCHANGE_INFO_SPOT)
    if (cacheado && ahora < cacheado.expiraEn) {
      return cacheado.datos
    }

    const url = `${BINANCE_SPOT_REST}${ENDPOINT_EXCHANGE_INFO_SPOT}`
    const datos: unknown = await this.obtenerJson<unknown>(
      url,
      ENDPOINT_EXCHANGE_INFO_SPOT,
      CACHE_TTL_EXCHANGE_INFO_MS,
    )

    const simbolos = new Set<string>()

    if (
      esObjeto(datos) &&
      Array.isArray(datos.symbols)
    ) {
      for (const item of datos.symbols) {
        if (!esObjeto(item)) continue
        const symbol = item.symbol
        const status = item.status
        if (typeof symbol === 'string' && status === 'TRADING') {
          simbolos.add(symbol)
        }
      }
    }

    this.cacheExchangeInfo.set(ENDPOINT_EXCHANGE_INFO_SPOT, {
      datos: simbolos,
      expiraEn: ahoraMs() + CACHE_TTL_EXCHANGE_INFO_MS,
    })

    return simbolos
  }

  /**
   * Obtiene los precios spot de todos los símbolos soportados en un solo
   * endpoint (ticker 24h). Incluye precio, cambio 24 h y volumen.
   */
  async obtenerPreciosSpot(): Promise<Record<string, PrecioMercado>> {
    const url = `${BINANCE_SPOT_REST}${ENDPOINT_TICKER_24HR_SPOT}`
    const datos: unknown = await this.obtenerJson<unknown>(
      url,
      'precios-spot',
      CACHE_TTL_PRECIOS_MS,
    )

    const precios: Record<string, PrecioMercado> = {}

    if (!Array.isArray(datos)) {
      return precios
    }

    const soportados = await this.obtenerSimbolosSoportadosSpot()

    for (const item of datos) {
      if (!esObjeto(item)) continue
      const simbolo = item.symbol
      if (typeof simbolo !== 'string' || !soportados.has(simbolo)) continue

      const precio = aPrecioPositivo(item.lastPrice)
      const cambio24h = aNumeroSeguro(item.priceChangePercent)
      const volumen24h = aNumeroSeguro(item.quoteVolume)
      const actualizadoEn = aNumeroSeguro(item.closeTime)

      precios[simbolo] = {
        simbolo,
        precio,
        cambio24h,
        volumen24h,
        actualizadoEn,
        fuente: 'binance',
        estado: precio === null ? 'error-api' : 'disponible',
      }
    }

    // Asegurar que cada símbolo soportado tenga entrada, aunque no haya ticker.
    for (const simbolo of soportados) {
      if (!(simbolo in precios)) {
        precios[simbolo] = {
          simbolo,
          precio: null,
          cambio24h: null,
          volumen24h: null,
          actualizadoEn: null,
          fuente: 'binance',
          estado: 'temporalmente-no-disponible',
          mensajeEstado: 'Sin cotización disponible en este momento.',
        }
      }
    }

    return precios
  }

  /**
   * Obtiene los precios de futuros USDT-M (mark/last) en un solo endpoint.
   */
  async obtenerPreciosFuturos(): Promise<Record<string, PrecioMercado>> {
    const url = `${BINANCE_FUTURES_REST}${ENDPOINT_TICKER_PRICE_FUTURES}`
    const datos: unknown = await this.obtenerJson<unknown>(
      url,
      'precios-futuros',
      CACHE_TTL_PRECIOS_MS,
    )

    const precios: Record<string, PrecioMercado> = {}

    if (!Array.isArray(datos)) {
      return precios
    }

    const soportados = await this.obtenerSimbolosSoportadosSpot()

    for (const item of datos) {
      if (!esObjeto(item)) continue
      const simbolo = item.symbol
      if (typeof simbolo !== 'string' || !soportados.has(simbolo)) continue

      const precio = aPrecioPositivo(item.price)

      precios[simbolo] = {
        simbolo,
        precio,
        cambio24h: null,
        volumen24h: null,
        actualizadoEn: ahoraMs(),
        fuente: 'binance',
        estado: precio === null ? 'error-api' : 'disponible',
      }
    }

    for (const simbolo of soportados) {
      if (!(simbolo in precios)) {
        precios[simbolo] = {
          simbolo,
          precio: null,
          cambio24h: null,
          volumen24h: null,
          actualizadoEn: null,
          fuente: 'binance',
          estado: 'temporalmente-no-disponible',
          mensajeEstado: 'Sin cotización de futuros disponible.',
        }
      }
    }

    return precios
  }
}

export const clienteBinance = new ClienteMercadoBinance()

/**
 * Construye el estado de precio normalizado para cada activo del catálogo,
 * distinguiendo entre soportados (con precio real) y no soportados
 * (estado mercado-no-soportado, precio nunca cero).
 */
export function construirPreciosPorActivo(
  preciosSpot: Record<string, PrecioMercado>,
  activos: readonly ActivoCatalogo[],
  ahora: number = ahoraMs(),
): Record<string, PrecioMercado> {
  const resultado: Record<string, PrecioMercado> = {}

  for (const activo of activos) {
    const spot = preciosSpot[activo.simbolo]

    if (activo.estadoMercado === 'no-disponible') {
      resultado[activo.simbolo] = {
        simbolo: activo.simbolo,
        precio: null,
        cambio24h: null,
        volumen24h: null,
        actualizadoEn: null,
        fuente: 'binance',
        estado: 'mercado-no-soportado',
        mensajeEstado: mensajeEstadoNoSoportado(activo),
      }
      continue
    }

    const precioSpot = spot ?? {
      simbolo: activo.simbolo,
      precio: null,
      cambio24h: null,
      volumen24h: null,
      actualizadoEn: null,
      fuente: 'binance',
      estado: 'cargando',
    }

    // El precio spot es la referencia principal para Markets.
    const entrada: PrecioMercado = {
      ...precioSpot,
      fuente: 'binance',
    }
    resultado[activo.simbolo] = entrada

    // Marcar como desactualizado si no se actualizó hace más de 10 s.
    if (
      entrada.estado === 'disponible' &&
      (entrada.actualizadoEn === null ||
        ahora - entrada.actualizadoEn > 10_000)
    ) {
      entrada.estado = 'desactualizado'
      entrada.mensajeEstado = 'Precio sin actualizar hace más de 10 segundos.'
    }
  }

  return resultado
}

function mensajeEstadoNoSoportado(activo: ActivoCatalogo): string {
  switch (activo.motivoNoDisponible) {
    case 'activo-migrado':
      return `El par ${activo.par} ya no opera en Binance; el activo se migró a ${activo.parAlternativo ?? activo.simboloAlternativo}.`
    case 'par-no-existe':
      return `El par ${activo.par} no está disponible en Binance.`
    default:
      return 'Mercado no disponible en este proveedor.'
  }
}

/**
 * Normaliza un conjunto de precios crudos de cualquier proveedor a la forma
 * PrecioMercado, sin exponer la estructura de la API al frontend.
 */
export function normalizarPrecio(
  simbolo: string,
  precio: number | null,
  opciones: {
    cambio24h?: number | null
    actualizadoEn?: number | null
    estado?: EstadoPrecioMercado
    mensajeEstado?: string
  } = {},
): PrecioMercado {
  return {
    simbolo,
    precio,
    cambio24h: opciones.cambio24h ?? null,
    volumen24h: null,
    actualizadoEn: opciones.actualizadoEn ?? null,
    fuente: 'binance',
    estado: opciones.estado ?? (precio === null ? 'error-api' : 'disponible'),
    mensajeEstado: opciones.mensajeEstado,
  }
}

export function precioEsVigente(
  precio: PrecioMercado | null | undefined,
  ahora: number,
): boolean {
  if (!precio) return false
  if (precio.estado !== 'disponible') return false
  if (precio.precio === null || precio.actualizadoEn === null) return false
  if (ahora - precio.actualizadoEn > 10_000) return false
  return true
}

export function esPrecioCeroOFaltante(
  precio: PrecioMercado | null | undefined,
): boolean {
  return (
    !precio ||
    precio.precio === null ||
    precio.precio === 0 ||
    precio.estado === 'mercado-no-soportado'
  )
}

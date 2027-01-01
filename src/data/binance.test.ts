import { describe, expect, it } from 'vitest'
import vercel from '../../vercel.json'
import { SIMBOLOS_ACTIVOS, SIMBOLOS_FUTUROS } from './activos'
import {
  INTERVALOS_VELA,
  LIMITE_VELAS,
  URL_KLINES_REST,
  URL_MARK_PRICE_KLINES,
  URL_WS_MARK_COMBINADO,
  URL_WS_SPOT_COMBINADO,
  parsearKlines,
  parsearMarkPrice,
  parsearMarkPriceActivo,
  parsearMarkPriceKlines,
  parsearMensajeKline,
  parsearPrecioSpot,
  parsearPrecioSpotActivo,
  urlKlineWs,
  urlKlines,
  urlMarkPriceKlines,
  urlStreamsMark,
  urlStreamsSpot,
} from './binance'

const politica = vercel.headers[0]?.headers.find(
  (cabecera) => cabecera.key === 'Content-Security-Policy',
)?.value

describe('endpoints de Binance', () => {
  it('permite en connect-src todos los orígenes usados por las URLs de Binance', () => {
    if (!politica) throw new Error('No se encontró Content-Security-Policy')
    const connectSrc = politica
      .split(';')
      .map((directiva) => directiva.trim())
      .find((directiva) => directiva.startsWith('connect-src '))
      ?.split(/\s+/)
      .slice(1)

    if (!connectSrc) throw new Error('No se encontró connect-src')

    const urls = [
      URL_KLINES_REST,
      URL_MARK_PRICE_KLINES,
      URL_WS_SPOT_COMBINADO,
      URL_WS_MARK_COMBINADO,
      ...SIMBOLOS_ACTIVOS.flatMap((simbolo) => [
        urlKlines('1m', 10, simbolo),
        urlKlineWs('1m', simbolo),
      ]),
      ...SIMBOLOS_FUTUROS.map((simbolo) => urlMarkPriceKlines(simbolo)),
    ]

    for (const url of urls) {
      expect(connectSrc, `origen no permitido para ${url}`).toContain(
        new URL(url).origin,
      )
    }
  })

  it('construye la URL REST de klines con símbolo, intervalo y límite', () => {
    const url = new URL(urlKlines('15m'))

    expect(`${url.origin}${url.pathname}`).toBe(URL_KLINES_REST)
    expect(url.searchParams.get('symbol')).toBe('BTCUSDT')
    expect(url.searchParams.get('interval')).toBe('15m')
    expect(url.searchParams.get('limit')).toBe(String(LIMITE_VELAS))
  })

  it('construye la URL del WebSocket de velas para cada intervalo', () => {
    expect(urlKlineWs('1m')).toBe(
      'wss://stream.binance.com:9443/ws/btcusdt@kline_1m',
    )
    expect(urlKlineWs('15m')).toBe(
      'wss://stream.binance.com:9443/ws/btcusdt@kline_15m',
    )
    expect(urlKlineWs('1h')).toBe(
      'wss://stream.binance.com:9443/ws/btcusdt@kline_1h',
    )
    expect(urlKlineWs('1d')).toBe(
      'wss://stream.binance.com:9443/ws/btcusdt@kline_1d',
    )
    expect(INTERVALOS_VELA).toEqual(['1m', '15m', '1h', '1d'])
    expect(urlKlineWs('15m', 'SOLUSDT')).toBe(
      'wss://stream.binance.com:9443/ws/solusdt@kline_15m',
    )
    expect(new URL(urlKlines('1h', 24, 'BNBUSDT')).searchParams.get('symbol')).toBe('BNBUSDT')
  })

  it('usa un solo stream combinado spot solo con los símbolos soportados', () => {
    const esperado =
      'wss://stream.binance.com:9443/stream?streams=' +
      'btcusdt@ticker/ethusdt@ticker/solusdt@ticker/bnbusdt@ticker/' +
      'adausdt@ticker/dotusdt@ticker/dogeusdt@ticker/' +
      'polusdt@ticker/paxgusdt@ticker'

    expect(urlStreamsSpot()).toBe(esperado)
    expect(URL_WS_SPOT_COMBINADO).toBe(esperado)
    expect(urlStreamsSpot(['BTCUSDT', 'ETHUSDT'])).toBe(
      'wss://stream.binance.com:9443/stream?streams=btcusdt@ticker/ethusdt@ticker',
    )
  })

  it('usa un solo stream combinado de mark price en la ruta /market solo con soportados', () => {
    const esperado =
      'wss://fstream.binance.com/market/stream?streams=' +
      SIMBOLOS_FUTUROS.map(
        (simbolo) => `${simbolo.toLowerCase()}@markPrice@1s`,
      ).join('/')

    expect(urlStreamsMark()).toBe(esperado)
    expect(URL_WS_MARK_COMBINADO).toBe(esperado)
    expect(urlStreamsMark(['ETHUSDT'])).toBe(
      'wss://fstream.binance.com/market/stream?streams=ethusdt@markPrice@1s',
    )
  })
})

describe('lectura de respuestas y mensajes', () => {
  it('parsea klines REST, ordena por tiempo y descarta filas inválidas', () => {
    const respuesta = [
      [1700000060000, '101', '103', '100', '102', '12'],
      [1700000000000, '100', '102', '99', '101', '10'],
      ['invalida'],
      [1700000120000, '0', '0', '0', '0', '0'],
    ]

    expect(parsearKlines(respuesta)).toEqual([
      { time: 1700000000, open: 100, high: 102, low: 99, close: 101 },
      { time: 1700000060, open: 101, high: 103, low: 100, close: 102 },
    ])
  })

  it('parsea un mensaje kline del WebSocket', () => {
    expect(
      parsearMensajeKline({
        e: 'kline',
        s: 'BTCUSDT',
        k: { t: 1700000000000, o: '100', h: '101', l: '99', c: '100.5' },
      }),
    ).toEqual({
      time: 1700000000,
      open: 100,
      high: 101,
      low: 99,
      close: 100.5,
    })
  })

  it('parsea el precio spot del stream de ticker', () => {
    expect(
      parsearPrecioSpot({ e: '24hrTicker', s: 'BTCUSDT', c: '100.25' }),
    ).toBe(100.25)
    expect(
      parsearPrecioSpot({ e: '24hrTicker', s: 'ETHUSDT', c: '100.25' }),
    ).toBeNull()
    expect(
      parsearPrecioSpot({ e: '24hrTicker', s: 'BTCUSDT', c: '-1' }),
    ).toBeNull()
  })

  it('parsea el precio spot de cualquier activo soportado, también en mensajes combinados', () => {
    for (const simbolo of SIMBOLOS_ACTIVOS) {
      const stream = `${simbolo.toLowerCase()}@ticker`
      const datos = {
        stream,
        data: {
          e: '24hrTicker',
          s: simbolo,
          c: '123.45',
        },
      }

      expect(parsearPrecioSpotActivo(datos)).toEqual({
        simbolo,
        precio: 123.45,
      })

      expect(parsearPrecioSpot(datos, simbolo)).toBe(123.45)
    }

    expect(
      parsearPrecioSpotActivo({ e: '24hrTicker', s: 'XRPUSDT', c: '1' }),
    ).toBeNull()
    expect(
      parsearPrecioSpotActivo({ e: '24hrTicker', s: 'ETHUSDT', c: '0' }),
    ).toBeNull()
  })

  it('incluye el cambio porcentual de 24 horas del ticker spot', () => {
    expect(
      parsearPrecioSpotActivo({
        e: '24hrTicker',
        s: 'ETHUSDT',
        c: '2500',
        P: '-2.35',
      }),
    ).toEqual({ simbolo: 'ETHUSDT', precio: 2500, cambio24h: -2.35 })
  })

  it('parsea el mark price de futuros', () => {
    expect(
      parsearMarkPrice({ e: 'markPriceUpdate', s: 'BTCUSDT', p: '101.75' }),
    ).toBe(101.75)
    expect(
      parsearMarkPrice({ e: 'markPriceUpdate', s: 'ETHUSDT', p: '101.75' }),
    ).toBeNull()
    expect(
      parsearMarkPrice({
        e: 'markPriceUpdate',
        s: 'BTCUSDT',
        p: 'no-es-numero',
      }),
    ).toBeNull()
  })

  it('parsea el mark price de cualquier activo soportado en mensajes combinados', () => {
    for (const simbolo of SIMBOLOS_ACTIVOS) {
      const stream = `${simbolo.toLowerCase()}@markPrice@1s`
      const datos = {
        stream,
        data: {
          e: 'markPriceUpdate',
          s: simbolo,
          p: '987.65',
        },
      }

      expect(parsearMarkPriceActivo(datos)).toEqual({
        simbolo,
        precio: 987.65,
      })
      expect(parsearMarkPrice(datos, simbolo)).toBe(987.65)
    }

    expect(
      parsearMarkPriceActivo({
        e: 'markPriceUpdate',
        s: 'XRPUSDT',
        p: '1',
      }),
    ).toBeNull()
    expect(
      parsearMarkPriceActivo({ e: 'ticker', s: 'ETHUSDT', p: '1' }),
    ).toBeNull()
    expect(
      parsearMarkPriceActivo({
        e: 'markPriceUpdate',
        s: 'BNBUSDT',
        p: '0',
      }),
    ).toBeNull()
  })
})

describe('mark price klines (fapi/v1)', () => {
  it('construye la URL REST de mark price klines con símbolo, intervalo y límites de tiempo', () => {
    const url = new URL(
      urlMarkPriceKlines('BTCUSDT', '1m', 1700000000000, 1700003600000, 60),
    )

    expect(`${url.origin}${url.pathname}`).toBe(URL_MARK_PRICE_KLINES)
    expect(url.searchParams.get('symbol')).toBe('BTCUSDT')
    expect(url.searchParams.get('interval')).toBe('1m')
    expect(url.searchParams.get('startTime')).toBe('1700000000000')
    expect(url.searchParams.get('endTime')).toBe('1700003600000')
    expect(url.searchParams.get('limit')).toBe('60')
  })

  it('usa límite por defecto 1500 y omite parámetros de tiempo cuando no se pasan', () => {
    const url = new URL(urlMarkPriceKlines('ETHUSDT'))

    expect(url.searchParams.get('limit')).toBe('1500')
    expect(url.searchParams.get('startTime')).toBeNull()
    expect(url.searchParams.get('endTime')).toBeNull()
  })

  it('parsea velas de mark price con openTime, closeTime, high y low, ordenadas y sin duplicados', () => {
    const respuesta = [
      [1700000060000, '101', '103', '100', '102', '12', 1700000120000],
      [1700000000000, '100', '102', '99', '101', '10', 1700000060000],
      ['invalida'],
      [1700000120000, '0', '0', '0', '0', '0', 1700000180000],
      [1700000000000, '100', '102', '99', '101', '10', 1700000060000],
    ]

    expect(parsearMarkPriceKlines(respuesta)).toEqual([
      { openTime: 1700000000000, closeTime: 1700000060000, high: 102, low: 99 },
      { openTime: 1700000060000, closeTime: 1700000120000, high: 103, low: 100 },
    ])
  })

  it('rechaza filas mal formadas, precios no finitos y closeTime anterior a openTime', () => {
    expect(parsearMarkPriceKlines(null)).toEqual([])
    expect(parsearMarkPriceKlines('no-es-array')).toEqual([])
    expect(
      parsearMarkPriceKlines([
        [1700000000000, '100', '102', '99', '101', '10', 1700000060000],
        // open (índice 1) no se usa, por eso esta fila es válida.
        [1700000060000, 'no-numero', '103', '100', '102', '12', 1700000120000],
        [
          1700000120000,
          '101',
          '-5',
          '100',
          '102',
          '12',
          1700000180000,
        ],
        [1700000180000, '101', '103', '100', '102', '12', 1700000120000],
      ]),
    ).toEqual([
      { openTime: 1700000000000, closeTime: 1700000060000, high: 102, low: 99 },
      {
        openTime: 1700000060000,
        closeTime: 1700000120000,
        high: 103,
        low: 100,
      },
    ])
  })
})

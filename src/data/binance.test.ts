import { describe, expect, it } from 'vitest'
import { SIMBOLOS_ACTIVOS } from './activos'
import {
  INTERVALOS_VELA,
  LIMITE_VELAS,
  URL_KLINES_REST,
  URL_WS_MARK_COMBINADO,
  URL_WS_SPOT_COMBINADO,
  parsearKlines,
  parsearMarkPrice,
  parsearMarkPriceActivo,
  parsearMensajeKline,
  parsearPrecioSpot,
  parsearPrecioSpotActivo,
  urlKlineWs,
  urlKlines,
  urlStreamsMark,
  urlStreamsSpot,
} from './binance'

describe('endpoints de Binance', () => {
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
      'adausdt@ticker/dotusdt@ticker/dogeusdt@ticker'

    expect(urlStreamsSpot()).toBe(esperado)
    expect(URL_WS_SPOT_COMBINADO).toBe(esperado)
    expect(urlStreamsSpot(['BTCUSDT', 'ETHUSDT'])).toBe(
      'wss://stream.binance.com:9443/stream?streams=btcusdt@ticker/ethusdt@ticker',
    )
  })

  it('usa un solo stream combinado de mark price en la ruta /market solo con soportados', () => {
    const esperado =
      'wss://fstream.binance.com/market/stream?streams=' +
      'btcusdt@markPrice@1s/ethusdt@markPrice@1s/' +
      'solusdt@markPrice@1s/bnbusdt@markPrice@1s/' +
      'adausdt@markPrice@1s/dotusdt@markPrice@1s/dogeusdt@markPrice@1s'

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

    // Símbolos no soportados del catálogo se rechazan (pares inexistentes o migrados)
    for (const simbolo of ['MATICUSDT', 'DOTCOM', 'ORO', 'PETRO']) {
      expect(
        parsearPrecioSpotActivo({ e: '24hrTicker', s: simbolo, c: '1' }),
      ).toBeNull()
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

    for (const simbolo of ['MATICUSDT', 'DOTCOM', 'ORO', 'PETRO']) {
      expect(
        parsearMarkPriceActivo({ e: 'markPriceUpdate', s: simbolo, p: '1' }),
      ).toBeNull()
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

import { describe, expect, it } from 'vitest'
import {
  INTERVALOS_VELA,
  LIMITE_VELAS,
  URL_KLINES_REST,
  URL_WS_MARK_PRICE,
  URL_WS_SPOT_TICKER,
  parsearKlines,
  parsearMarkPrice,
  parsearMensajeKline,
  parsearPrecioSpot,
  urlKlineWs,
  urlKlines,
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
  })

  it('usa el stream spot para el precio spot y la ruta /market para el mark price', () => {
    expect(URL_WS_SPOT_TICKER).toBe(
      'wss://stream.binance.com:9443/ws/btcusdt@ticker',
    )
    expect(URL_WS_MARK_PRICE).toBe(
      'wss://fstream.binance.com/market/ws/btcusdt@markPrice@1s',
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
    expect(parsearPrecioSpot({ e: '24hrTicker', s: 'BTCUSDT', c: '-1' })).toBeNull()
  })

  it('parsea el mark price de futuros', () => {
    expect(
      parsearMarkPrice({ e: 'markPriceUpdate', s: 'BTCUSDT', p: '101.75' }),
    ).toBe(101.75)
    expect(
      parsearMarkPrice({ e: 'markPriceUpdate', s: 'ETHUSDT', p: '101.75' }),
    ).toBeNull()
    expect(
      parsearMarkPrice({ e: 'markPriceUpdate', s: 'BTCUSDT', p: 'no-es-numero' }),
    ).toBeNull()
  })
})

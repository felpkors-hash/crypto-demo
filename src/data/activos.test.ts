import { describe, expect, it } from 'vitest'
import { ACTIVOS, SIMBOLOS_ACTIVOS, SIMBOLO, esSimboloActivo, obtenerActivo } from './activos'

describe('catálogo de activos', () => {
  it('define los 11 activos contra USDT en un solo lugar', () => {
    expect(ACTIVOS.map((activo) => activo.simbolo)).toEqual([
      'BTCUSDT',
      'ETHUSDT',
      'SOLUSDT',
      'BNBUSDT',
      'ADAUSDT',
      'DOTUSDT',
      'DOGEUSDT',
      'MATICUSDT',
      'DOTCOM',
      'ORO',
      'PETRO',
    ])
    expect(ACTIVOS.map((activo) => activo.codigo)).toEqual([
      'BTC',
      'ETH',
      'SOL',
      'BNB',
      'ADA',
      'DOT',
      'DOGE',
      'MATIC',
      'DOTCOM',
      'ORO',
      'PETRO',
    ])
    expect(ACTIVOS.map((activo) => activo.par)).toEqual([
      'BTC/USDT',
      'ETH/USDT',
      'SOL/USDT',
      'BNB/USDT',
      'ADA/USDT',
      'DOT/USDT',
      'DOGE/USDT',
      'MATIC/USDT',
      'TECH/USDT',
      'ORO/USDT',
      'PETRO/USDT',
    ])
    expect(new Set(SIMBOLOS_ACTIVOS).size).toBe(ACTIVOS.length)
    expect(SIMBOLO).toBe('BTCUSDT')
  })

  it('reconoce símbolos del catálogo y rechaza los demás', () => {
    for (const activo of ACTIVOS) {
      expect(esSimboloActivo(activo.simbolo)).toBe(true)
      expect(obtenerActivo(activo.simbolo)).toEqual(activo)
    }

    // Nuevos símbolos reconocidos
    for (const simbolo of SIMBOLOS_ACTIVOS) {
      expect(esSimboloActivo(simbolo)).toBe(true)
    }

    // Símbolos fuera del catálogo
    expect(esSimboloActivo('XRPUSDT')).toBe(false)
    expect(esSimboloActivo('btcusdt')).toBe(false)
    expect(esSimboloActivo(null)).toBe(false)
    expect(obtenerActivo('XRPUSDT')).toBeUndefined()
  })
})

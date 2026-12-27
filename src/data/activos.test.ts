import { describe, expect, it } from 'vitest'
import { ACTIVOS, SIMBOLOS_ACTIVOS, SIMBOLO, esSimboloActivo, obtenerActivo } from './activos'

describe('catálogo de activos', () => {
  it('define BTC, ETH, SOL y BNB contra USDT en un solo lugar', () => {
    expect(ACTIVOS.map((activo) => activo.simbolo)).toEqual([
      'BTCUSDT',
      'ETHUSDT',
      'SOLUSDT',
      'BNBUSDT',
    ])
    expect(ACTIVOS.map((activo) => activo.codigo)).toEqual([
      'BTC',
      'ETH',
      'SOL',
      'BNB',
    ])
    expect(ACTIVOS.map((activo) => activo.par)).toEqual([
      'BTC/USDT',
      'ETH/USDT',
      'SOL/USDT',
      'BNB/USDT',
    ])
    expect(new Set(SIMBOLOS_ACTIVOS).size).toBe(ACTIVOS.length)
    expect(SIMBOLO).toBe('BTCUSDT')
  })

  it('reconoce símbolos del catálogo y rechaza los demás', () => {
    for (const activo of ACTIVOS) {
      expect(esSimboloActivo(activo.simbolo)).toBe(true)
      expect(obtenerActivo(activo.simbolo)).toEqual(activo)
    }

    expect(esSimboloActivo('XRPUSDT')).toBe(false)
    expect(esSimboloActivo('btcusdt')).toBe(false)
    expect(esSimboloActivo(null)).toBe(false)
    expect(obtenerActivo('XRPUSDT')).toBeUndefined()
  })
})

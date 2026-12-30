import { describe, expect, it } from 'vitest'
import {
  ACTIVOS,
  ACTIVOS_APALANCABLES,
  ACTIVOS_SOPORTADOS,
  SIMBOLOS_ACTIVOS,
  SIMBOLOS_FUTUROS,
  SIMBOLO,
  esSimboloActivo,
  esSimboloEnCatalogo,
  obtenerActivo,
  obtenerActivoPorCodigo,
  obtenerSectores,
} from './activos'

const SIMBOLOS_ESPERADOS = [
  'BTCUSDT',
  'ETHUSDT',
  'SOLUSDT',
  'BNBUSDT',
  'ADAUSDT',
  'DOTUSDT',
  'DOGEUSDT',
  'POLUSDT',
  'PAXGUSDT',
]

describe('catálogo de activos', () => {
  it('solo contiene mercados reales y los nueve símbolos disponibles', () => {
    expect(ACTIVOS.map((activo) => activo.simbolo)).toEqual(SIMBOLOS_ESPERADOS)
    expect(new Set(ACTIVOS.map((activo) => activo.codigo)).size).toBe(
      ACTIVOS.length,
    )
    expect(SIMBOLO).toBe('BTCUSDT')
    expect(
      ACTIVOS.some((activo) => (activo.simbolo as string) === 'MATICUSDT'),
    ).toBe(false)
    expect(
      ACTIVOS.some((activo) => (activo.simbolo as string) === 'DOTCOM'),
    ).toBe(false)
    expect(ACTIVOS.some((activo) => (activo.simbolo as string) === 'ORO')).toBe(
      false,
    )
    expect(
      ACTIVOS.some((activo) => (activo.simbolo as string) === 'PETRO'),
    ).toBe(false)
  })

  it('usa los mismos símbolos spot y futuros disponibles', () => {
    expect(SIMBOLOS_ACTIVOS).toEqual(SIMBOLOS_ESPERADOS)
    expect(ACTIVOS_SOPORTADOS.map((activo) => activo.simbolo)).toEqual(
      SIMBOLOS_ESPERADOS,
    )
    expect(SIMBOLOS_FUTUROS).toEqual(
      ACTIVOS_APALANCABLES.map((activo) => activo.simbolo),
    )
    expect(new Set(SIMBOLOS_ACTIVOS).size).toBe(SIMBOLOS_ACTIVOS.length)
  })

  it('identifica únicamente símbolos del catálogo', () => {
    for (const simbolo of SIMBOLOS_ESPERADOS) {
      expect(esSimboloActivo(simbolo)).toBe(true)
      expect(esSimboloEnCatalogo(simbolo)).toBe(true)
    }
    for (const simbolo of ['MATICUSDT', 'DOTCOM', 'ORO', 'PETRO', 'XRPUSDT']) {
      expect(esSimboloActivo(simbolo)).toBe(false)
      expect(esSimboloEnCatalogo(simbolo)).toBe(false)
    }
    expect(esSimboloActivo('btcusdt')).toBe(false)
    expect(esSimboloActivo(null)).toBe(false)
  })

  it('expone POL y PAXG como mercados Spot reales y PAXG como materia prima', () => {
    expect(obtenerActivo('POLUSDT')).toMatchObject({
      codigo: 'POL',
      nombre: 'Polygon',
      categoria: 'criptomoneda',
      par: 'POL/USDT',
    })
    expect(obtenerActivo('PAXGUSDT')).toMatchObject({
      codigo: 'PAXG',
      nombre: 'Oro tokenizado (PAXG)',
      categoria: 'materia-prima',
      par: 'PAXG/USDT',
    })
    expect(obtenerActivoPorCodigo('PAXG')?.simbolo).toBe('PAXGUSDT')
    expect(obtenerActivo('DOTCOM')).toBeUndefined()
    expect(obtenerActivoPorCodigo('ORO')).toBeUndefined()
  })

  it('expone solo los sectores del catálogo', () => {
    expect(obtenerSectores()).toEqual([
      { clave: 'criptomoneda', etiqueta: 'Criptomonedas' },
      { clave: 'materia-prima', etiqueta: 'Materias primas' },
    ])
  })
})

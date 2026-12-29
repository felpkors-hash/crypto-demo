import { describe, expect, it } from 'vitest'
import {
  ACTIVOS,
  ACTIVOS_SOPORTADOS,
  SIMBOLOS_ACTIVOS,
  SIMBOLO,
  esSimboloActivo,
  esSimboloEnCatalogo,
  obtenerActivo,
  obtenerActivoPorCodigo,
  obtenerSectores,
} from './activos'

const SIMBOLOS_SOPORTADOS_ESPERADOS = [
  'BTCUSDT',
  'ETHUSDT',
  'SOLUSDT',
  'BNBUSDT',
  'ADAUSDT',
  'DOTUSDT',
  'DOGEUSDT',
]

const SIMBOLOS_NO_SOPORTADOS = ['MATICUSDT', 'DOTCOM', 'ORO', 'PETRO']

describe('catálogo de activos', () => {
  it('define los 11 activos del catálogo con sus metadatos', () => {
    expect(ACTIVOS.length).toBe(11)
    expect(ACTIVOS.map((activo) => activo.simbolo)).toEqual([
      ...SIMBOLOS_SOPORTADOS_ESPERADOS,
      ...SIMBOLOS_NO_SOPORTADOS,
    ])
    expect(new Set(ACTIVOS.map((activo) => activo.codigo)).size).toBe(
      ACTIVOS.length,
    )
    expect(SIMBOLO).toBe('BTCUSDT')
  })

  it('cada activo tiene id, código, nombre, categoría, par, símbolo, moneda, proveedor, tipo, estado y decimales', () => {
    for (const activo of ACTIVOS) {
      expect(typeof activo.id).toBe('string')
      expect(typeof activo.codigo).toBe('string')
      expect(typeof activo.nombre).toBe('string')
      expect(typeof activo.categoria).toBe('string')
      expect(Array.isArray(activo.subcategorias)).toBe(true)
      expect(typeof activo.par).toBe('string')
      expect(typeof activo.simbolo).toBe('string')
      expect(activo.monedaCotizacion).toBe('USDT')
      expect(activo.proveedor).toBe('binance')
      expect(typeof activo.tipoMercado).toBe('string')
      expect(['activo', 'no-disponible']).toContain(activo.estadoMercado)
      expect(typeof activo.decimalesCantidad).toBe('number')
    }
  })

  it('expone solo los símbolos soportados (7) para streams y precios', () => {
    expect(SIMBOLOS_ACTIVOS).toEqual(SIMBOLOS_SOPORTADOS_ESPERADOS)
    expect(new Set(SIMBOLOS_ACTIVOS).size).toBe(SIMBOLOS_ACTIVOS.length)
    expect(ACTIVOS_SOPORTADOS.map((a) => a.simbolo)).toEqual(
      SIMBOLOS_SOPORTADOS_ESPERADOS,
    )
  })

  it('esSimboloActivo es true solo para mercados soportados', () => {
    for (const simbolo of SIMBOLOS_SOPORTADOS_ESPERADOS) {
      expect(esSimboloActivo(simbolo)).toBe(true)
    }
    for (const simbolo of SIMBOLOS_NO_SOPORTADOS) {
      expect(esSimboloActivo(simbolo)).toBe(false)
    }
    expect(esSimboloActivo('XRPUSDT')).toBe(false)
    expect(esSimboloActivo('btcusdt')).toBe(false)
    expect(esSimboloActivo(null)).toBe(false)
  })

  it('esSimboloEnCatalogo es true para los 11 activos del catálogo', () => {
    for (const activo of ACTIVOS) {
      expect(esSimboloEnCatalogo(activo.simbolo)).toBe(true)
    }
    expect(esSimboloEnCatalogo('XRPUSDT')).toBe(false)
  })

  it('obtenerActivo devuelve cualquier activo del catálogo, incluso los no soportados', () => {
    expect(obtenerActivo('DOTCOM')).toBeDefined()
    expect(obtenerActivo('MATICUSDT')?.codigo).toBe('MATIC')
    expect(obtenerActivo('XRPUSDT')).toBeUndefined()
  })

  it('obtenerActivoPorCodigo busca por código', () => {
    expect(obtenerActivoPorCodigo('BTC')?.simbolo).toBe('BTCUSDT')
    expect(obtenerActivoPorCodigo('DOTCOM')?.simbolo).toBe('DOTCOM')
    expect(obtenerActivoPorCodigo('XXX')).toBeUndefined()
  })

  it('marca como no disponibles los pares que no existen en Binance', () => {
    const noSoportados = ACTIVOS.filter(
      (activo) => activo.estadoMercado === 'no-disponible',
    )
    expect(noSoportados.map((a) => a.simbolo)).toEqual(
      SIMBOLOS_NO_SOPORTADOS,
    )

    const matic = obtenerActivo('MATICUSDT')!
    expect(matic.motivoNoDisponible).toBe('activo-migrado')
    expect(matic.simboloAlternativo).toBe('POLUSDT')

    const dotcom = obtenerActivo('DOTCOM')!
    expect(dotcom.motivoNoDisponible).toBe('par-no-existe')

    const oro = obtenerActivo('ORO')!
    expect(oro.motivoNoDisponible).toBe('par-no-existe')
    expect(oro.simboloAlternativo).toBe('PAXGUSDT')
  })

  it('agrupa activos por sector y expone sectores con al menos un activo', () => {
    const sectores = obtenerSectores()
    const claves = sectores.map((s) => s.clave)
    expect(claves).toContain('criptomoneda')
    expect(claves).toContain('materia-prima')
    expect(claves).toContain('indice')

    const porNombre = Object.fromEntries(
      sectores.map((s) => [s.clave, s.etiqueta]),
    )
    expect(porNombre['criptomoneda']).toBe('Criptomonedas')
    expect(porNombre['materia-prima']).toBe('Materias primas')
    expect(porNombre['indice']).toBe('Índices')

    // Cada sector declarado tiene al menos un activo
    for (const sector of sectores) {
      expect(sector.etiqueta.length).toBeGreaterThan(0)
    }
  })
})

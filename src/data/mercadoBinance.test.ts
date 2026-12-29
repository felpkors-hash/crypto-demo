import { describe, expect, it } from 'vitest'
import {
  construirPreciosPorActivo,
  esPrecioCeroOFaltante,
  normalizarPrecio,
  precioEsVigente,
} from './mercadoBinance'
import { ACTIVOS, obtenerActivo } from './activos'
import type { PrecioMercado } from './tiposMercado'

const ahoraBase = 1_700_000_000_000

function precioMercado(sobreescritura: Partial<PrecioMercado> = {}): PrecioMercado {
  return {
    simbolo: 'BTCUSDT',
    precio: 50_000,
    cambio24h: 2.4,
    volumen24h: 1_000_000,
    actualizadoEn: ahoraBase,
    fuente: 'binance',
    estado: 'disponible',
    ...sobreescritura,
  }
}

describe('normalización de precios de mercado', () => {
  it('normaliza un precio disponible sin exponer la estructura de Binance', () => {
    const p = normalizarPrecio('BTCUSDT', 50_000, {
      cambio24h: 2.4,
      actualizadoEn: ahoraBase,
    })

    expect(p.simbolo).toBe('BTCUSDT')
    expect(p.precio).toBe(50_000)
    expect(p.cambio24h).toBe(2.4)
    expect(p.actualizadoEn).toBe(ahoraBase)
    expect(p.fuente).toBe('binance')
    expect(p.estado).toBe('disponible')
    expect(p.precio).toBeGreaterThan(0)
  })

  it('un precio ausente nunca se normaliza como cero', () => {
    const p = normalizarPrecio('DOTCOM', null, {
      estado: 'mercado-no-soportado',
      mensajeEstado: 'Par no disponible',
    })

    expect(p.precio).toBeNull()
    expect(p.estado).toBe('mercado-no-soportado')
    expect(p.precio).not.toBe(0)
  })

  it('precioEsVigente requiere disponible, precio positivo y actualizado hace <= 10 s', () => {
    expect(precioEsVigente(precioMercado(), ahoraBase + 5_000)).toBe(true)
    expect(precioEsVigente(precioMercado(), ahoraBase + 10_000)).toBe(true)
    expect(precioEsVigente(precioMercado(), ahoraBase + 10_001)).toBe(false)
    expect(
      precioEsVigente(precioMercado({ estado: 'cargando' }), ahoraBase),
    ).toBe(false)
    expect(
      precioEsVigente(precioMercado({ precio: null }), ahoraBase),
    ).toBe(false)
    expect(precioEsVigente(null, ahoraBase)).toBe(false)
    expect(precioEsVigente(undefined, ahoraBase)).toBe(false)
  })

  it('esPrecioCeroOFaltante detecta precios nulos, cero y mercados no soportados', () => {
    expect(esPrecioCeroOFaltante(precioMercado())).toBe(false)
    expect(esPrecioCeroOFaltante(precioMercado({ precio: null }))).toBe(true)
    expect(esPrecioCeroOFaltante(precioMercado({ precio: 0 }))).toBe(true)
    expect(
      esPrecioCeroOFaltante(precioMercado({ estado: 'mercado-no-soportado' })),
    ).toBe(true)
    expect(esPrecioCeroOFaltante(null)).toBe(true)
    expect(esPrecioCeroOFaltante(undefined)).toBe(true)
  })
})

describe('construirPreciosPorActivo', () => {
  const preciosSpot: Record<string, PrecioMercado> = {
    BTCUSDT: precioMercado({ simbolo: 'BTCUSDT', precio: 50_000 }),
    ETHUSDT: precioMercado({ simbolo: 'ETHUSDT', precio: 2_500 }),
  }

  it('incluye solo precios reales para activos soportados y precios nulos (no cero) para no soportados', () => {
    const resultado = construirPreciosPorActivo(preciosSpot, ACTIVOS, ahoraBase)

    const btc = resultado['BTCUSDT']
    expect(btc?.precio).toBe(50_000)
    expect(btc?.estado).toBe('disponible')

    const dotcom = resultado['DOTCOM']
    expect(dotcom?.precio).toBeNull()
    expect(dotcom?.estado).toBe('mercado-no-soportado')
    expect(dotcom?.precio).not.toBe(0)

    const petro = resultado['PETRO']
    expect(petro?.precio).toBeNull()
    expect(petro?.estado).toBe('mercado-no-soportado')
  })

  it('los activos sin cotización se marcan como temporalmente no disponibles', () => {
    const soloBtc: Record<string, PrecioMercado> = {
      BTCUSDT: precioMercado({ simbolo: 'BTCUSDT', precio: 50_000 }),
    }
    const resultado = construirPreciosPorActivo(soloBtc, ACTIVOS, ahoraBase)

    const eth = resultado['ETHUSDT']
    expect(eth?.estado).toBe('cargando')
    expect(eth?.precio).toBeNull()
  })

  it('los datos desactualizados (>10 s) se marcan como desactualizados', () => {
    const viejo = precioMercado({
      simbolo: 'BTCUSDT',
      precio: 50_000,
      actualizadoEn: ahoraBase - 20_000,
    })
    const resultado = construirPreciosPorActivo(
      { BTCUSDT: viejo },
      [obtenerActivo('BTCUSDT')!],
      ahoraBase,
    )

    expect(resultado['BTCUSDT']?.estado).toBe('desactualizado')
  })
})

describe('activos sin par USDT / alternativas de cotización', () => {
  it('MATIC migró a POL y no se confunde con un par vigente', () => {
    const matic = obtenerActivo('MATICUSDT')!
    expect(matic.estadoMercado).toBe('no-disponible')
    expect(matic.motivoNoDisponible).toBe('activo-migrado')
    expect(matic.simboloAlternativo).toBe('POLUSDT')
  })

  it('DOTCOM, ORO y PETRO tienen par inexistente en Binance', () => {
    for (const simbolo of ['DOTCOM', 'ORO', 'PETRO']) {
      const activo = obtenerActivo(simbolo)!
      expect(activo.estadoMercado).toBe('no-disponible')
      expect(activo.motivoNoDisponible).toBe('par-no-existe')
    }
    const oro = obtenerActivo('ORO')!
    expect(oro.simboloAlternativo).toBe('PAXGUSDT')
  })
})

import { describe, expect, it } from 'vitest'
import {
  UMBRAL_PRECIO_DESACTUALIZADO_MS,
  estaPrecioDesactualizado,
  obtenerBloqueoOperacion,
  obtenerPrecioVigente,
} from './precios'
import type { PrecioEnVivo } from './tipos'

describe('precio desactualizado', () => {
  it('usa un umbral de 10 segundos', () => {
    expect(UMBRAL_PRECIO_DESACTUALIZADO_MS).toBe(10_000)
  })

  it('no avisa antes de 10 segundos ni justo a los 10 segundos', () => {
    expect(estaPrecioDesactualizado(1000, 1000)).toBe(false)
    expect(estaPrecioDesactualizado(1000, 10_999)).toBe(false)
    expect(estaPrecioDesactualizado(1000, 11_000)).toBe(false)
  })

  it('avisa cuando pasan más de 10 segundos desde la última actualización', () => {
    expect(estaPrecioDesactualizado(1000, 11_001)).toBe(true)
    expect(estaPrecioDesactualizado(1000, 25_000)).toBe(true)
  })

  it('permite configurar otro umbral', () => {
    expect(estaPrecioDesactualizado(1000, 1501, 500)).toBe(true)
    expect(estaPrecioDesactualizado(1000, 1500, 500)).toBe(false)
  })
})

describe('obtenerBloqueoOperacion', () => {
  function precioEnVivo(cambios: Partial<PrecioEnVivo> = {}): PrecioEnVivo {
    return {
      precio: 50_000,
      actualizadoEn: 10_000,
      estado: 'conectado',
      intentosReconexion: 0,
      ...cambios,
    }
  }

  it('permite operar con conexión, precio y actualización de 10 segundos o menos', () => {
    expect(obtenerBloqueoOperacion(precioEnVivo(), 20_000)).toBeNull()
  })

  it('bloquea si no hay conexión', () => {
    expect(
      obtenerBloqueoOperacion(precioEnVivo({ estado: 'conectando' }), 10_000),
    ).toBe('sin-conexion')
    expect(
      obtenerBloqueoOperacion(precioEnVivo({ estado: 'reconectando' }), 10_000),
    ).toBe('sin-conexion')
    expect(
      obtenerBloqueoOperacion(precioEnVivo({ estado: 'desconectado' }), 10_000),
    ).toBe('sin-conexion')
  })

  it('bloquea si todavía no hay precio o actualización', () => {
    expect(
      obtenerBloqueoOperacion(
        precioEnVivo({ precio: null, actualizadoEn: null }),
        10_000,
      ),
    ).toBe('sin-precio')
    expect(
      obtenerBloqueoOperacion(precioEnVivo({ actualizadoEn: null }), 10_000),
    ).toBe('sin-precio')
  })

  it('bloquea si el precio supera 10 segundos sin actualizarse', () => {
    expect(obtenerBloqueoOperacion(precioEnVivo(), 20_001)).toBe(
      'precio-desactualizado',
    )
  })
})

describe('obtenerPrecioVigente', () => {
  function precioEnVivo(cambios: Partial<PrecioEnVivo> = {}): PrecioEnVivo {
    return {
      precio: 50_000,
      actualizadoEn: 10_000,
      estado: 'conectado',
      intentosReconexion: 0,
      ...cambios,
    }
  }

  it('devuelve el precio solo si está conectado, presente, es positivo y tiene 10 segundos o menos', () => {
    expect(obtenerPrecioVigente(precioEnVivo(), 20_000)).toBe(50_000)
    expect(obtenerPrecioVigente(precioEnVivo(), 20_001)).toBeNull()
    expect(
      obtenerPrecioVigente(precioEnVivo({ estado: 'reconectando' }), 10_000),
    ).toBeNull()
    expect(
      obtenerPrecioVigente(
        precioEnVivo({ precio: null, actualizadoEn: null }),
        10_000,
      ),
    ).toBeNull()
    expect(obtenerPrecioVigente(precioEnVivo({ precio: 0 }), 10_000)).toBeNull()
    expect(
      obtenerPrecioVigente(precioEnVivo({ precio: -1 }), 10_000),
    ).toBeNull()
    expect(
      obtenerPrecioVigente(precioEnVivo({ precio: Number.NaN }), 10_000),
    ).toBeNull()
    expect(obtenerPrecioVigente(undefined, 10_000)).toBeNull()
  })
})

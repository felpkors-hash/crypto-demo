import { describe, expect, it } from 'vitest'
import {
  UMBRAL_PRECIO_DESACTUALIZADO_MS,
  estaPrecioDesactualizado,
} from './precios'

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

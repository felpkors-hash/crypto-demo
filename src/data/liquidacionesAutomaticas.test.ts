import { describe, expect, it } from 'vitest'
import {
  claveMark,
  olvidarMarkEvaluado,
  obtenerMarksPendientes,
} from './liquidacionesAutomaticas'
import type { UltimosMarksEvaluados } from './liquidacionesAutomaticas'
import type { PrecioEnVivo, PreciosPorActivo } from './tipos'

function precio(
  valor: number | null,
  actualizadoEn: number | null,
): PrecioEnVivo {
  return {
    precio: valor,
    actualizadoEn,
    estado: 'conectado',
    intentosReconexion: 0,
  }
}

function preciosMark(): PreciosPorActivo {
  return {
    BTCUSDT: precio(50_000, 1000),
    ETHUSDT: precio(2500, 2000),
    SOLUSDT: precio(100, 3000),
    BNBUSDT: precio(600, 4000),
  }
}

describe('liquidaciones automáticas multi-activo', () => {
  it('calcula una clave solo con precio y actualización presentes', () => {
    expect(claveMark(precio(50_000, 1000))).toBe('1000:50000')
    expect(claveMark(precio(null, null))).toBeNull()
    expect(claveMark(precio(50_000, null))).toBeNull()
    expect(claveMark(precio(null, 1000))).toBeNull()
  })

  it('devuelve un pendiente por cada activo con mark price fresco y no evaluado', () => {
    const pendientes = obtenerMarksPendientes(preciosMark(), 4500, {})

    expect(pendientes.map((pendiente) => pendiente.simbolo)).toEqual([
      'BTCUSDT',
      'ETHUSDT',
      'SOLUSDT',
      'BNBUSDT',
    ])
    expect(pendientes[0]).toMatchObject({
      simbolo: 'BTCUSDT',
      clave: '1000:50000',
      mark: { precio: 50_000 },
    })
  })

  it('omite los activos ya evaluados con el mismo mark y los que no tienen precio fresco', () => {
    const mark = preciosMark()
    mark.ETHUSDT = precio(2500, 1000)
    mark.SOLUSDT = precio(null, null)
    mark.BNBUSDT = {
      ...precio(600, 4000),
      estado: 'reconectando',
    }
    const ultimos: UltimosMarksEvaluados = {
      BTCUSDT: '1000:50000',
    }

    // BTC ya se evaluó con ese mark; ETH sigue fresco; SOL no tiene precio; BNB no tiene conexión.
    expect(
      obtenerMarksPendientes(mark, 10_000, ultimos).map(
        (pendiente) => pendiente.simbolo,
      ),
    ).toEqual(['ETHUSDT'])

    // ETH justo en el límite de 10 s sigue siendo válido.
    const enElLimite = obtenerMarksPendientes(mark, 11_000, ultimos)
    expect(enElLimite.map((pendiente) => pendiente.simbolo)).toEqual([
      'ETHUSDT',
    ])
    expect(enElLimite[0].clave).toBe('1000:2500')

    // Pasado el umbral, ETH queda bloqueado por precio desactualizado.
    expect(obtenerMarksPendientes(mark, 11_001, ultimos)).toEqual([])
  })

  it('vuelve a evaluar un activo cuando cambia su mark price', () => {
    const mark = preciosMark()
    const ultimos: UltimosMarksEvaluados = {
      BTCUSDT: '1000:50000',
    }
    mark.BTCUSDT = precio(49_500, 2000)

    const pendientes = obtenerMarksPendientes(mark, 4500, ultimos)

    expect(pendientes[0]).toMatchObject({
      simbolo: 'BTCUSDT',
      clave: '2000:49500',
    })
  })

  it('permite revaluar el mismo mark después de un conflicto remoto', () => {
    const mark = preciosMark()
    const ultimos: UltimosMarksEvaluados = { BTCUSDT: '1000:50000' }

    expect(obtenerMarksPendientes(mark, 4500, ultimos)).toHaveLength(3)
    expect(olvidarMarkEvaluado(ultimos, 'BTCUSDT', '1000:50000')).toBe(true)
    expect(obtenerMarksPendientes(mark, 4500, ultimos)[0].simbolo).toBe(
      'BTCUSDT',
    )
    expect(olvidarMarkEvaluado(ultimos, 'BTCUSDT', 'obsoleto')).toBe(false)
  })
})

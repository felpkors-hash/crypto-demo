import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { ACTIVOS } from './activos'
import { usePreciosMercado, crearPreciosInicial } from './usePreciosMercado'
import { clienteBinance } from './mercadoBinance'

vi.mock('./mercadoBinance', async (_importActual) => {
  const actual = await vi.importActual<typeof import('./mercadoBinance')>(
    './mercadoBinance',
  )
  return {
    ...actual,
    clienteBinance: {
      ...actual.clienteBinance,
      obtenerPreciosSpot: vi.fn(),
    },
  }
})

const mockObtenerPreciosSpot = vi.mocked(
  clienteBinance.obtenerPreciosSpot,
)

function precioDisponible(
  simbolo: string,
  precio: number,
  actualizadoEn: number = Date.now(),
): any {
  return {
    simbolo,
    precio,
    cambio24h: 1.5,
    volumen24h: 100,
    actualizadoEn,
    fuente: 'binance',
    estado: 'disponible' as const,
  }
}

function preciosSpot(tarjetas: Record<string, any> = {}): Record<string, any> {
  const base: Record<string, any> = {}
  for (const activo of ACTIVOS) {
    base[activo.simbolo] = precioDisponible(activo.simbolo, 100)
  }
  return { ...base, ...tarjetas }
}

beforeEach(() => {
  mockObtenerPreciosSpot.mockReset()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('usePreciosMercado', () => {
  it('inicia en estado cargando y sin precio cero para ningún activo', () => {
    const { result } = renderHook(() => usePreciosMercado())

    expect(result.current.estado).toBe('cargando')
    expect(result.current.error).toBeNull()
    for (const activo of ACTIVOS) {
      expect(result.current.precios[activo.simbolo].precio).toBeNull()
      expect(result.current.precios[activo.simbolo].estado).toBe('cargando')
      expect(result.current.precios[activo.simbolo].precio).not.toBe(0)
    }
  })

  it('pasa a listo con precios reales y nunca muestra cero como sustituto', async () => {
    mockObtenerPreciosSpot.mockResolvedValue(preciosSpot())

    const { result } = renderHook(() => usePreciosMercado())

    await vi.waitFor(() => {
      expect(result.current.estado).toBe('listo')
    })

    expect(result.current.error).toBeNull()
    for (const activo of ACTIVOS) {
      const p = result.current.precios[activo.simbolo]
      expect(p.precio).not.toBe(0)
      if (activo.estadoMercado === 'activo') {
        expect(p.precio).toBe(100)
        expect(p.estado).toBe('disponible')
      } else {
        expect(p.precio).toBeNull()
        expect(p.estado).toBe('mercado-no-soportado')
      }
    }
  })

  it('un activo con precio nulo no bloquea al resto (aislamiento de fallos)', async () => {
    const spot = preciosSpot()
    spot['SOLUSDT'] = { ...spot['SOLUSDT'], precio: null, estado: 'error-api' }
    mockObtenerPreciosSpot.mockResolvedValue(spot)

    const { result } = renderHook(() => usePreciosMercado())

    await vi.waitFor(() => {
      expect(result.current.estado).toBe('listo')
    })

    expect(result.current.precios['BTCUSDT'].precio).toBe(100)
    expect(result.current.precios['SOLUSDT'].precio).toBeNull()
    expect(result.current.precios['SOLUSDT'].precio).not.toBe(0)
  })

  it('un error de API deja el estado en error', async () => {
    mockObtenerPreciosSpot.mockRejectedValue(new Error('caída de Binance'))

    const { result } = renderHook(() => usePreciosMercado())

    await vi.waitFor(() => {
      expect(result.current.estado).toBe('error')
    })

    expect(result.current.error).toBeTruthy()
  })

  it('marca como desactualizado un precio con más de 10 s sin actualizar', async () => {
    const spot = preciosSpot()
    spot['BTCUSDT'] = precioDisponible('BTCUSDT', 50_000, Date.now() - 20_000)
    mockObtenerPreciosSpot.mockResolvedValue(spot)

    const { result } = renderHook(() => usePreciosMercado())

    await vi.waitFor(() => {
      expect(result.current.precios['BTCUSDT'].estado).toBe('desactualizado')
    })

    expect(result.current.precios['BTCUSDT'].precio).toBe(50_000)
  })

  it('mercados no soportados (DOTCOM, ORO, PETRO, MATIC) tienen precio nulo y estado explícito', async () => {
    mockObtenerPreciosSpot.mockResolvedValue(preciosSpot())

    const { result } = renderHook(() => usePreciosMercado())

    await vi.waitFor(() => {
      expect(result.current.estado).toBe('listo')
    })

    for (const simbolo of ['DOTCOM', 'ORO', 'PETRO', 'MATICUSDT']) {
      const p = result.current.precios[simbolo]
      expect(p.precio).toBeNull()
      expect(p.precio).not.toBe(0)
      expect(p.estado).toBe('mercado-no-soportado')
    }
  })

  it('crearPreciosInicial no contiene precios cero', () => {
    const inicial = crearPreciosInicial()
    for (const activo of ACTIVOS) {
      expect(inicial[activo.simbolo].precio).toBeNull()
      expect(inicial[activo.simbolo].precio).not.toBe(0)
      expect(inicial[activo.simbolo].estado).toBe('cargando')
    }
  })
})

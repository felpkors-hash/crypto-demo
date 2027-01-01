import { describe, expect, it } from 'vitest'
import {
  SALDO_INICIAL_USDT,
  aplicarResultadoCompra,
  aplicarResultadoVenta,
  crearEstadoInicial,
} from './carteraSpot'
import { comprarActivo, venderActivo } from '../engine'
import type { ResultadoCartera } from '../engine'

function desenvolver<T>(resultado: ResultadoCartera<T>): T {
  if (!resultado.ok) {
    throw new Error(`Error inesperado: ${resultado.error}`)
  }

  return resultado.valor
}

function crearEstadoPrueba() {
  const estado = crearEstadoInicial()
  return {
    ...estado,
    cartera: { ...estado.cartera, saldo: 10_000 },
  }
}

describe('cartera spot', () => {
  it('crea una cartera inicial con 200 USDT y sin operaciones', () => {
    const estado = crearEstadoInicial()

    expect(SALDO_INICIAL_USDT).toBe(200)
    expect(estado.cartera.saldo).toBe(200)
    expect(estado.cartera.activos).toEqual([])
    expect(estado.operaciones).toEqual([])
  })

  it('aplica una compra y registra la operación sin mutar el estado anterior', () => {
    const inicial = crearEstadoPrueba()
    const resultado = desenvolver(
      comprarActivo(inicial.cartera, 'BTCUSDT', 1000, 50_000, 100),
    )

    const siguiente = aplicarResultadoCompra(inicial, resultado)

    expect(siguiente.cartera.saldo).toBeCloseTo(8999.5, 10)
    expect(siguiente.cartera.activos).toHaveLength(1)
    expect(siguiente.cartera.activos[0].simbolo).toBe('BTCUSDT')
    expect(siguiente.cartera.activos[0].cantidad).toBeCloseTo(0.02, 10)
    expect(siguiente.cartera.activos[0].costoTotal).toBeCloseTo(1000.5, 10)
    expect(siguiente.operaciones).toHaveLength(1)
    expect(siguiente.operaciones[0]).toMatchObject({
      tipo: 'compra',
      simbolo: 'BTCUSDT',
      timestamp: 100,
      precio: 50_000,
      monto: 1000,
    })
    expect(siguiente.operaciones[0].comision).toBeCloseTo(0.5, 10)
    if (siguiente.operaciones[0].tipo === 'compra') {
      expect(siguiente.operaciones[0].totalPagado).toBeCloseTo(1000.5, 10)
      expect(siguiente.operaciones[0].cantidad).toBeCloseTo(0.02, 10)
    }
    expect(inicial.cartera.saldo).toBe(10_000)
    expect(inicial.cartera.activos).toEqual([])
    expect(inicial.operaciones).toEqual([])
  })

  it('aplica una venta parcial y conserva el activo restante', () => {
    const inicial = crearEstadoPrueba()
    const compra = desenvolver(
      comprarActivo(inicial.cartera, 'BTCUSDT', 1000, 50_000, 100),
    )
    const trasCompra = aplicarResultadoCompra(inicial, compra)
    const venta = desenvolver(
      venderActivo(trasCompra.cartera, 'BTCUSDT', 0.01, 60_000, 200),
    )

    const trasVenta = aplicarResultadoVenta(trasCompra, venta)

    expect(trasVenta.cartera.activos).toHaveLength(1)
    expect(trasVenta.cartera.activos[0].cantidad).toBeCloseTo(0.01, 10)
    expect(trasVenta.cartera.saldo).toBeCloseTo(9599.2, 10)
    expect(trasVenta.operaciones).toHaveLength(2)
    expect(trasVenta.operaciones[1]).toMatchObject({
      tipo: 'venta',
      simbolo: 'BTCUSDT',
      timestamp: 200,
      precio: 60_000,
    })
    expect(trasVenta.operaciones[1].comision).toBeCloseTo(0.3, 10)
    if (trasVenta.operaciones[1].tipo === 'venta') {
      expect(trasVenta.operaciones[1].importeBruto).toBeCloseTo(600, 10)
      expect(trasVenta.operaciones[1].importeNeto).toBeCloseTo(599.7, 10)
      expect(trasVenta.operaciones[1].gananciaRealizada).toBeCloseTo(99.45, 10)
    }
    expect(trasCompra.operaciones).toHaveLength(1)
    expect(trasCompra.cartera.activos[0].cantidad).toBeCloseTo(0.02, 10)
  })

  it('al vender todo elimina el activo de la cartera', () => {
    const inicial = crearEstadoPrueba()
    const compra = desenvolver(
      comprarActivo(inicial.cartera, 'BTCUSDT', 1000, 50_000, 100),
    )
    const trasCompra = aplicarResultadoCompra(inicial, compra)
    const cantidadTotal = trasCompra.cartera.activos[0].cantidad
    const venta = desenvolver(
      venderActivo(
        trasCompra.cartera,
        'BTCUSDT',
        cantidadTotal,
        55_000,
        300,
      ),
    )

    const trasVenta = aplicarResultadoVenta(trasCompra, venta)

    expect(trasVenta.cartera.activos).toEqual([])
    expect(trasVenta.operaciones).toHaveLength(2)
    expect(trasVenta.operaciones[1].cantidad).toBeCloseTo(cantidadTotal, 10)
  })
})

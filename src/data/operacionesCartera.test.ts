import { describe, expect, it } from 'vitest'
import {
  TARIFA_TAKER,
  comprarActivo,
} from '../engine'
import type { Cartera, ResultadoCartera } from '../engine'
import {
  convertirImporte,
  obtenerMontoMaximoCompra,
  obtenerValorMaximoCompra,
  previsualizarCompra,
  previsualizarVenta,
  previsualizarVentaTodo,
} from './operacionesCartera'
import type { UnidadImporte } from './operacionesCartera'

function desenvolver<T>(resultado: ResultadoCartera<T>): T {
  if (!resultado.ok) {
    throw new Error(`Error inesperado: ${resultado.error}`)
  }

  return resultado.valor
}

function carteraConBtc(
  monto = 1000,
  precio = 50_000,
): Cartera {
  return desenvolver(
    comprarActivo({ saldo: 10_000, activos: [] }, 'BTCUSDT', monto, precio, 1),
  ).cartera
}

describe('obtenerMontoMaximoCompra', () => {
  it.each([10_000, 9999.9975, 9599.2, 100.05, 0.01, 123.456789, 1000])(
    'usa todo el saldo de %s USDT incluyendo la comisión sin errores de decimales',
    (saldo) => {
      const monto = obtenerMontoMaximoCompra(saldo)
      const totalPagado = monto + monto * TARIFA_TAKER
      const resultado = comprarActivo(
        { saldo, activos: [] },
        'BTCUSDT',
        monto,
        50_000,
        1,
      )

      expect(monto).toBeGreaterThan(0)
      expect(monto).toBeCloseTo(saldo / (1 + TARIFA_TAKER), 10)
      expect(totalPagado).toBeLessThanOrEqual(saldo)
      expect(saldo - totalPagado).toBeLessThan(saldo * 1e-12 + 1e-12)
      expect(resultado.ok).toBe(true)
      if (resultado.ok) {
        expect(resultado.valor.cartera.saldo).toBeGreaterThanOrEqual(0)
        expect(resultado.valor.cartera.saldo).toBeLessThan(
          saldo * 1e-12 + 1e-12,
        )
      }
    },
  )

  it('resuelve el caso de 10000 USDT donde dividir por 1,0005 deja un residuo mayor que el saldo', () => {
    const monto = obtenerMontoMaximoCompra(10_000)
    const resultado = desenvolver(
      comprarActivo({ saldo: 10_000, activos: [] }, 'BTCUSDT', monto, 50_000, 1),
    )

    expect(resultado.totalPagado).toBeLessThanOrEqual(10_000)
    expect(resultado.totalPagado).toBeCloseTo(10_000, 8)
    expect(resultado.cartera.saldo).toBeCloseTo(0, 10)
  })

  it('devuelve 0 para saldos no positivos o no finitos', () => {
    for (const saldo of [0, -1, -0.01, Number.NaN, Infinity, -Infinity]) {
      expect(obtenerMontoMaximoCompra(saldo)).toBe(0)
    }
  })
})

describe('obtenerValorMaximoCompra', () => {
  it('en USDT devuelve el monto máximo antes de la comisión', () => {
    const saldo = 10_000

    expect(obtenerValorMaximoCompra(saldo, 50_000, 'USDT')).toBe(
      obtenerMontoMaximoCompra(saldo),
    )
  })

  it.each([
    [10_000, 50_000],
    [10_000, 43_210.12],
    [123.45, 33_333.3333],
    [0.3, 0.001],
  ])(
    'en BTC usa todo el saldo de %s USDT al precio %s sin error de decimales',
    (saldo, precio) => {
      const cartera: Cartera = { saldo, activos: [] }
      const cantidad = obtenerValorMaximoCompra(saldo, precio, 'BTC')
      const preview = desenvolver(
        previsualizarCompra(cartera, 'BTC', cantidad, precio, 10),
      )

      expect(cantidad).toBeGreaterThan(0)
      expect(cantidad).toBeCloseTo(
        obtenerMontoMaximoCompra(saldo) / precio,
        12,
      )
      expect(preview.totalPagado).toBeLessThanOrEqual(saldo)
      expect(saldo - preview.totalPagado).toBeLessThan(
        saldo * 1e-12 + 1e-12,
      )
      expect(preview.cartera.saldo).toBeGreaterThanOrEqual(0)
    },
  )

  it('devuelve 0 si no hay saldo o si falta un precio válido para BTC', () => {
    expect(obtenerValorMaximoCompra(0, 50_000, 'USDT')).toBe(0)
    expect(obtenerValorMaximoCompra(10_000, 50_000, 'BTC')).toBeGreaterThan(0)

    for (const precio of [null, 0, -1, Number.NaN, Infinity]) {
      expect(obtenerValorMaximoCompra(10_000, precio, 'BTC')).toBe(0)
    }
  })
})

describe('previsualizarCompra', () => {
  const cartera: Cartera = { saldo: 10_000, activos: [] }

  it('en USDT compra con el monto indicado y suma la comisión al total pagado', () => {
    const resultado = desenvolver(
      previsualizarCompra(cartera, 'USDT', 1000, 50_000, 100),
    )

    expect(resultado.monto).toBe(1000)
    expect(resultado.cantidad).toBeCloseTo(0.02, 12)
    expect(resultado.comision).toBeCloseTo(0.5, 12)
    expect(resultado.totalPagado).toBeCloseTo(1000.5, 12)
    expect(resultado.cartera.saldo).toBeCloseTo(8999.5, 12)
    expect(resultado.timestamp).toBe(100)
  })

  it('en BTC recibe exactamente esa cantidad y muestra el total en USDT con comisión', () => {
    const resultado = desenvolver(
      previsualizarCompra(cartera, 'BTC', 0.02, 50_000, 100),
    )

    expect(resultado.monto).toBeCloseTo(1000, 12)
    expect(resultado.cantidad).toBeCloseTo(0.02, 12)
    expect(resultado.cartera.activos[0].cantidad).toBeCloseTo(0.02, 12)
    expect(resultado.comision).toBeCloseTo(0.5, 12)
    expect(resultado.totalPagado).toBeCloseTo(1000.5, 12)
    expect(resultado.cartera.saldo).toBeCloseTo(8999.5, 12)
  })

  it('mantiene fija la unidad USDT y recalcula BTC con el precio más reciente', () => {
    const a50Mil = desenvolver(
      previsualizarCompra(cartera, 'USDT', 1000, 50_000, 100),
    )
    const a40Mil = desenvolver(
      previsualizarCompra(cartera, 'USDT', 1000, 40_000, 200),
    )

    expect(a50Mil.monto).toBe(1000)
    expect(a40Mil.monto).toBe(1000)
    expect(a50Mil.totalPagado).toBeCloseTo(1000.5, 12)
    expect(a40Mil.totalPagado).toBeCloseTo(1000.5, 12)
    expect(a50Mil.cantidad).toBeCloseTo(0.02, 12)
    expect(a40Mil.cantidad).toBeCloseTo(0.025, 12)
  })

  it('mantiene fija la unidad BTC y recalcula el total en USDT con el precio más reciente', () => {
    const a50Mil = desenvolver(
      previsualizarCompra(cartera, 'BTC', 0.02, 50_000, 100),
    )
    const a60Mil = desenvolver(
      previsualizarCompra(cartera, 'BTC', 0.02, 60_000, 200),
    )

    expect(a50Mil.cantidad).toBeCloseTo(0.02, 12)
    expect(a60Mil.cantidad).toBeCloseTo(0.02, 12)
    expect(a50Mil.totalPagado).toBeCloseTo(1000.5, 12)
    expect(a60Mil.totalPagado).toBeCloseTo(1200.6, 12)
    expect(a60Mil.comision).toBeCloseTo(0.6, 12)
  })

  it('rechaza saldo insuficiente en ambas unidades', () => {
    expect(
      previsualizarCompra({ saldo: 10_000, activos: [] }, 'USDT', 10_000, 50_000, 1),
    ).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })
    expect(
      previsualizarCompra({ saldo: 10_000, activos: [] }, 'BTC', 1, 50_000, 1),
    ).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })
  })

  it('rechaza importes y precios inválidos', () => {
    for (const unidad of ['USDT', 'BTC'] as const) {
      for (const valor of [0, -1, Number.NaN, Infinity, -Infinity]) {
        expect(previsualizarCompra(cartera, unidad, valor, 50_000, 1)).toEqual({
          ok: false,
          error: 'MONTO_INVALIDO',
        })
      }

      for (const precio of [0, -1, Number.NaN, Infinity, -Infinity]) {
        expect(previsualizarCompra(cartera, unidad, 100, precio, 1)).toEqual({
          ok: false,
          error: 'PRECIO_INVALIDO',
        })
      }
    }
  })
})

describe('previsualizarVenta', () => {
  const cartera = carteraConBtc()

  it('en BTC vende la cantidad indicada y calcula bruto, comisión y neto', () => {
    const resultado = desenvolver(
      previsualizarVenta(cartera, 'BTC', 0.01, 60_000, 200),
    )

    expect(resultado.cantidad).toBeCloseTo(0.01, 12)
    expect(resultado.importeBruto).toBeCloseTo(600, 12)
    expect(resultado.comision).toBeCloseTo(0.3, 12)
    expect(resultado.importeNeto).toBeCloseTo(599.7, 12)
    expect(resultado.gananciaRealizada).toBeCloseTo(99.45, 12)
  })

  it('en USDT el monto es el valor bruto del BTC vendido y la comisión se descuenta de lo recibido', () => {
    const resultado = desenvolver(
      previsualizarVenta(cartera, 'USDT', 600, 60_000, 200),
    )

    expect(resultado.cantidad).toBeCloseTo(0.01, 12)
    expect(resultado.importeBruto).toBeCloseTo(600, 12)
    expect(resultado.comision).toBeCloseTo(0.3, 12)
    expect(resultado.importeNeto).toBeCloseTo(599.7, 12)
    expect(resultado.importeNeto).toBeCloseTo(600 - 0.3, 12)
    expect(resultado.gananciaRealizada).toBeCloseTo(99.45, 12)
  })

  it('mantiene fijo el importe USDT y recalcula el BTC vendido con el precio más reciente', () => {
    const a60Mil = desenvolver(
      previsualizarVenta(cartera, 'USDT', 600, 60_000, 100),
    )
    const a50Mil = desenvolver(
      previsualizarVenta(cartera, 'USDT', 600, 50_000, 200),
    )

    expect(a60Mil.importeBruto).toBeCloseTo(600, 12)
    expect(a50Mil.importeBruto).toBeCloseTo(600, 12)
    expect(a60Mil.importeNeto).toBeCloseTo(599.7, 12)
    expect(a50Mil.importeNeto).toBeCloseTo(599.7, 12)
    expect(a60Mil.cantidad).toBeCloseTo(0.01, 12)
    expect(a50Mil.cantidad).toBeCloseTo(0.012, 12)
  })

  it('mantiene fija la cantidad BTC y recalcula el neto en USDT con el precio más reciente', () => {
    const a60Mil = desenvolver(
      previsualizarVenta(cartera, 'BTC', 0.01, 60_000, 100),
    )
    const a50Mil = desenvolver(
      previsualizarVenta(cartera, 'BTC', 0.01, 50_000, 200),
    )

    expect(a60Mil.cantidad).toBeCloseTo(0.01, 12)
    expect(a50Mil.cantidad).toBeCloseTo(0.01, 12)
    expect(a60Mil.importeBruto).toBeCloseTo(600, 12)
    expect(a50Mil.importeBruto).toBeCloseTo(500, 12)
    expect(a60Mil.importeNeto).toBeCloseTo(599.7, 12)
    expect(a50Mil.importeNeto).toBeCloseTo(499.75, 12)
  })

  it('en ETH, SOL y BNB vende la cantidad exacta del activo sin dividirla por el precio', () => {
    const casos: readonly [string, 'ETH' | 'SOL' | 'BNB', number, number][] = [
      ['ETHUSDT', 'ETH', 2500, 3000],
      ['SOLUSDT', 'SOL', 100, 120],
      ['BNBUSDT', 'BNB', 500, 600],
    ]

    for (const [simbolo, codigo, precioCompra, precioVenta] of casos) {
      const carteraActivo = desenvolver(
        comprarActivo(
          { saldo: 10_000, activos: [] },
          simbolo,
          1000,
          precioCompra,
          1,
        ),
      ).cartera
      const cantidadVender = 0.25
      const esperadoBruto = cantidadVender * precioVenta
      const esperadoComision = esperadoBruto * TARIFA_TAKER
      const esperadoNeto = esperadoBruto - esperadoComision

      const resultado = desenvolver(
        previsualizarVenta(
          carteraActivo,
          codigo,
          cantidadVender,
          precioVenta,
          2,
          simbolo,
        ),
      )

      expect(resultado.cantidad).toBeCloseTo(cantidadVender, 12)
      expect(resultado.importeBruto).toBeCloseTo(esperadoBruto, 12)
      expect(resultado.comision).toBeCloseTo(esperadoComision, 12)
      expect(resultado.importeNeto).toBeCloseTo(esperadoNeto, 12)
    }
  })

  it('rechaza vender más BTC del disponible en ambas unidades', () => {
    expect(previsualizarVenta(cartera, 'BTC', 0.03, 60_000, 1)).toEqual({
      ok: false,
      error: 'ACTIVO_INSUFICIENTE',
    })
    expect(previsualizarVenta(cartera, 'USDT', 1300, 60_000, 1)).toEqual({
      ok: false,
      error: 'ACTIVO_INSUFICIENTE',
    })
    expect(
      previsualizarVenta({ saldo: 100, activos: [] }, 'BTC', 0.01, 60_000, 1),
    ).toEqual({ ok: false, error: 'ACTIVO_INSUFICIENTE' })
  })

  it('rechaza importes y precios inválidos', () => {
    for (const unidad of ['USDT', 'BTC'] as const) {
      for (const valor of [0, -1, Number.NaN, Infinity, -Infinity]) {
        expect(previsualizarVenta(cartera, unidad, valor, 60_000, 1)).toEqual({
          ok: false,
          error: 'CANTIDAD_INVALIDA',
        })
      }

      for (const precio of [0, -1, Number.NaN, Infinity, -Infinity]) {
        expect(previsualizarVenta(cartera, unidad, 0.01, precio, 1)).toEqual({
          ok: false,
          error: 'PRECIO_INVALIDO',
        })
      }
    }
  })
})

describe('previsualizarVentaTodo', () => {
  it('vende la cantidad exacta del activo y lo elimina de la cartera', () => {
    const carteraConDecimales = desenvolver(
      comprarActivo(
        desenvolver(
          comprarActivo({ saldo: 1, activos: [] }, 'BTCUSDT', 0.1, 1, 1),
        ).cartera,
        'BTCUSDT',
        0.2,
        1,
        2,
      ),
    ).cartera

    const resultado = desenvolver(
      previsualizarVentaTodo(carteraConDecimales, 55_000, 300),
    )

    expect(resultado.cantidad).toBeCloseTo(0.3, 12)
    expect(resultado.importeBruto).toBeCloseTo(16_500, 9)
    expect(resultado.comision).toBeCloseTo(8.25, 12)
    expect(resultado.importeNeto).toBeCloseTo(16_491.75, 9)
    expect(resultado.cartera.activos).toEqual([])
  })

  it('rechaza precios inválidos o la ausencia de BTC', () => {
    const cartera = carteraConBtc()

    for (const precio of [0, -1, Number.NaN, Infinity, -Infinity]) {
      expect(previsualizarVentaTodo(cartera, precio, 1)).toEqual({
        ok: false,
        error: 'PRECIO_INVALIDO',
      })
    }

    expect(
      previsualizarVentaTodo({ saldo: 100, activos: [] }, 60_000, 1),
    ).toEqual({ ok: false, error: 'ACTIVO_INSUFICIENTE' })
  })
})

describe('convertirImporte', () => {
  it('convierte entre USDT y BTC usando el precio indicado', () => {
    expect(convertirImporte(1000, 'USDT', 'BTC', 50_000)).toBeCloseTo(0.02, 12)
    expect(convertirImporte(0.02, 'BTC', 'USDT', 50_000)).toBeCloseTo(1000, 12)
    expect(convertirImporte(1000, 'USDT', 'USDT', 0)).toBe(1000)
    expect(convertirImporte(0.02, 'BTC', 'BTC', 0)).toBe(0.02)
  })

  it('devuelve null si no se puede convertir', () => {
    for (const unidad of ['USDT', 'BTC'] as const) {
      const unidadDestino: UnidadImporte =
        unidad === 'USDT' ? 'BTC' : 'USDT'

      for (const valor of [0, -1, Number.NaN, Infinity]) {
        expect(convertirImporte(valor, unidad, unidadDestino, 50_000)).toBeNull()
      }

      for (const precio of [0, -1, Number.NaN, Infinity]) {
        expect(convertirImporte(100, unidad, unidadDestino, precio)).toBeNull()
      }
    }
  })
})

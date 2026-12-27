import { describe, expect, it } from 'vitest'
import {
  TARIFA_TAKER,
  comprarActivo,
  valorCartera,
  venderActivo,
} from './index'
import type { Cartera, ResultadoCartera } from './index'

function desenvolver<T>(resultado: ResultadoCartera<T>): T {
  if (!resultado.ok) {
    throw new Error(`Error inesperado: ${resultado.error}`)
  }

  return resultado.valor
}

function congelar<T>(valor: T): T {
  if (
    valor !== null &&
    typeof valor === 'object' &&
    !Object.isFrozen(valor)
  ) {
    Object.freeze(valor)
    for (const hijo of Object.values(valor as Record<string, unknown>)) {
      congelar(hijo)
    }
  }

  return valor
}

describe('comprar y mantener: caso obligatorio', () => {
  it('compras, venta parcial y valoración producen las cifras esperadas', () => {
    const inicial: Cartera = { saldo: 1000, activos: [] }

    const compra1 = desenvolver(
      comprarActivo(inicial, 'BTCUSDT', 200, 100, 1000),
    )
    expect(compra1.cantidad).toBeCloseTo(2, 10)
    expect(compra1.comision).toBeCloseTo(0.1, 10)
    expect(compra1.totalPagado).toBeCloseTo(200.1, 10)
    expect(compra1.cartera.saldo).toBeCloseTo(799.9, 10)
    expect(compra1.cartera.activos).toHaveLength(1)
    expect(compra1.cartera.activos[0].simbolo).toBe('BTCUSDT')
    expect(compra1.cartera.activos[0].cantidad).toBeCloseTo(2, 10)
    expect(compra1.cartera.activos[0].costoTotal).toBeCloseTo(200.1, 10)
    expect(compra1.timestamp).toBe(1000)

    const compra2 = desenvolver(
      comprarActivo(compra1.cartera, 'BTCUSDT', 200, 200, 2000),
    )
    expect(compra2.cantidad).toBeCloseTo(1, 10)
    expect(compra2.comision).toBeCloseTo(0.1, 10)
    expect(compra2.cartera.saldo).toBeCloseTo(599.8, 10)
    expect(compra2.cartera.activos).toHaveLength(1)
    expect(compra2.cartera.activos[0].cantidad).toBeCloseTo(3, 10)
    expect(compra2.cartera.activos[0].costoTotal).toBeCloseTo(400.2, 10)

    const venta = desenvolver(
      venderActivo(compra2.cartera, 'BTCUSDT', 1.5, 200, 3000),
    )
    expect(venta.cantidad).toBeCloseTo(1.5, 10)
    expect(venta.importeBruto).toBeCloseTo(300, 10)
    expect(venta.comision).toBeCloseTo(0.15, 10)
    expect(venta.importeNeto).toBeCloseTo(299.85, 10)
    expect(venta.costoVendido).toBeCloseTo(200.1, 10)
    expect(venta.gananciaRealizada).toBeCloseTo(99.75, 10)
    expect(venta.cartera.saldo).toBeCloseTo(899.65, 10)
    expect(venta.cartera.activos).toHaveLength(1)
    expect(venta.cartera.activos[0].cantidad).toBeCloseTo(1.5, 10)
    expect(venta.cartera.activos[0].costoTotal).toBeCloseTo(200.1, 10)

    const valor = desenvolver(
      valorCartera(venta.cartera, { BTCUSDT: 200 }),
    )
    expect(valor.activos).toHaveLength(1)
    expect(valor.activos[0].precioActual).toBe(200)
    expect(valor.activos[0].valorMercado).toBeCloseTo(300, 10)
    expect(valor.activos[0].costoTotal).toBeCloseTo(200.1, 10)
    expect(valor.activos[0].gananciaNoRealizada).toBeCloseTo(99.9, 10)
    expect(valor.valorActivos).toBeCloseTo(300, 10)
    expect(valor.gananciaNoRealizadaTotal).toBeCloseTo(99.9, 10)
    expect(valor.valorTotal).toBeCloseTo(1199.65, 10)
    expect(valor.saldo).toBeCloseTo(899.65, 10)
  })

  it('expone la tarifa taker de 0.0005', () => {
    expect(TARIFA_TAKER).toBe(0.0005)
  })
})

describe('comprarActivo', () => {
  it('rechaza montos inválidos con MONTO_INVALIDO', () => {
    for (const monto of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(
        comprarActivo({ saldo: 1000, activos: [] }, 'BTCUSDT', monto, 100, 1000),
      ).toEqual({ ok: false, error: 'MONTO_INVALIDO' })
    }
  })

  it('rechaza precios inválidos con PRECIO_INVALIDO', () => {
    for (const precio of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(
        comprarActivo({ saldo: 1000, activos: [] }, 'BTCUSDT', 200, precio, 1000),
      ).toEqual({ ok: false, error: 'PRECIO_INVALIDO' })
    }
  })

  it('rechaza saldo insuficiente, incluido el saldo que solo cubre el monto y no la comisión', () => {
    expect(
      comprarActivo({ saldo: 100, activos: [] }, 'BTCUSDT', 200, 100, 1000),
    ).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })

    expect(
      comprarActivo({ saldo: 200, activos: [] }, 'BTCUSDT', 200, 100, 1000),
    ).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })

    expect(
      comprarActivo({ saldo: 200.09, activos: [] }, 'BTCUSDT', 200, 100, 1000),
    ).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })
  })

  it('rechaza saldos negativos o no finitos con SALDO_INSUFICIENTE', () => {
    for (const saldo of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(
        comprarActivo({ saldo, activos: [] }, 'BTCUSDT', 200, 100, 1000),
      ).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })
    }
  })

  it('acepta un saldo exactamente igual a monto más comisión', () => {
    const resultado = desenvolver(
      comprarActivo({ saldo: 200.1, activos: [] }, 'BTCUSDT', 200, 100, 1000),
    )

    expect(resultado.cartera.saldo).toBeCloseTo(0, 10)
    expect(resultado.cartera.activos[0].cantidad).toBeCloseTo(2, 10)
    expect(resultado.cartera.activos[0].costoTotal).toBeCloseTo(200.1, 10)
  })
})

describe('venderActivo', () => {
  it('al vender todo elimina el activo de la cartera sin restos', () => {
    const compra = desenvolver(
      comprarActivo({ saldo: 1000, activos: [] }, 'ETHUSDT', 100, 3, 1000),
    )
    const cantidadComprada = compra.cartera.activos[0].cantidad
    expect(cantidadComprada).toBeCloseTo(100 / 3, 10)

    const venta = desenvolver(
      venderActivo(compra.cartera, 'ETHUSDT', cantidadComprada, 4, 2000),
    )

    expect(venta.cartera.activos).toEqual([])
    expect(venta.cantidad).toBeCloseTo(cantidadComprada, 10)
    expect(venta.costoVendido).toBeCloseTo(100.05, 10)
    expect(venta.cartera.saldo).toBeCloseTo(
      1000 - 100.05 + venta.importeNeto,
      10,
    )
  })

  it('al vender todo no deja restos por decimales como 0.1 + 0.2', () => {
    const compra1 = desenvolver(
      comprarActivo({ saldo: 1, activos: [] }, 'BTCUSDT', 0.1, 1, 1000),
    )
    const compra2 = desenvolver(
      comprarActivo(compra1.cartera, 'BTCUSDT', 0.2, 1, 2000),
    )

    expect(compra2.cartera.activos[0].cantidad).toBeCloseTo(0.3, 12)

    const venta = desenvolver(
      venderActivo(compra2.cartera, 'BTCUSDT', 0.3, 1, 3000),
    )

    expect(venta.cartera.activos).toEqual([])
    expect(venta.costoVendido).toBeCloseTo(0.30015, 10)
  })

  it('rechaza cantidades inválidas con CANTIDAD_INVALIDA', () => {
    const compra = desenvolver(
      comprarActivo({ saldo: 1000, activos: [] }, 'BTCUSDT', 200, 100, 1000),
    )

    for (const cantidad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(
        venderActivo(compra.cartera, 'BTCUSDT', cantidad, 100, 2000),
      ).toEqual({ ok: false, error: 'CANTIDAD_INVALIDA' })
    }
  })

  it('rechaza precios inválidos con PRECIO_INVALIDO', () => {
    const compra = desenvolver(
      comprarActivo({ saldo: 1000, activos: [] }, 'BTCUSDT', 200, 100, 1000),
    )

    for (const precio of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(
        venderActivo(compra.cartera, 'BTCUSDT', 1, precio, 2000),
      ).toEqual({ ok: false, error: 'PRECIO_INVALIDO' })
    }
  })

  it('rechaza activos inexistentes o cantidades superiores a las disponibles', () => {
    const compra = desenvolver(
      comprarActivo({ saldo: 1000, activos: [] }, 'BTCUSDT', 200, 100, 1000),
    )

    expect(
      venderActivo(compra.cartera, 'ETHUSDT', 1, 100, 2000),
    ).toEqual({ ok: false, error: 'ACTIVO_INSUFICIENTE' })

    expect(
      venderActivo(compra.cartera, 'BTCUSDT', 2.01, 100, 2000),
    ).toEqual({ ok: false, error: 'ACTIVO_INSUFICIENTE' })

    expect(
      venderActivo(compra.cartera, 'BTCUSDT', 2.000000001, 100, 2000),
    ).toEqual({ ok: false, error: 'ACTIVO_INSUFICIENTE' })
  })
})

describe('valorCartera', () => {
  it('calcula el valor total y las ganancias con varios activos', () => {
    const compraBtc = desenvolver(
      comprarActivo({ saldo: 1000, activos: [] }, 'BTCUSDT', 200, 100, 1000),
    )
    const compraEth = desenvolver(
      comprarActivo(compraBtc.cartera, 'ETHUSDT', 100, 50, 2000),
    )

    expect(compraEth.cartera.saldo).toBeCloseTo(699.85, 10)
    expect(compraEth.cartera.activos.map((activo) => activo.simbolo)).toEqual([
      'BTCUSDT',
      'ETHUSDT',
    ])

    const venta = desenvolver(
      venderActivo(compraEth.cartera, 'BTCUSDT', 1, 200, 3000),
    )
    expect(venta.cartera.activos).toHaveLength(2)
    expect(venta.cartera.saldo).toBeCloseTo(899.75, 10)

    const eth = venta.cartera.activos.find(
      (activo) => activo.simbolo === 'ETHUSDT',
    )
    expect(eth?.cantidad).toBeCloseTo(2, 10)
    expect(eth?.costoTotal).toBeCloseTo(100.05, 10)

    const valor = desenvolver(
      valorCartera(venta.cartera, { BTCUSDT: 200, ETHUSDT: 60 }),
    )

    expect(valor.activos).toHaveLength(2)
    expect(valor.valorActivos).toBeCloseTo(320, 10)
    expect(valor.valorTotal).toBeCloseTo(1219.75, 10)
    expect(valor.gananciaNoRealizadaTotal).toBeCloseTo(119.9, 10)
    expect(valor.saldo).toBeCloseTo(899.75, 10)
  })

  it('una cartera sin activos vale su saldo', () => {
    const valor = desenvolver(
      valorCartera({ saldo: 50, activos: [] }, {}),
    )

    expect(valor.valorActivos).toBe(0)
    expect(valor.gananciaNoRealizadaTotal).toBe(0)
    expect(valor.valorTotal).toBe(50)
    expect(valor.activos).toEqual([])
  })

  it('rechaza precios faltantes o inválidos de un activo en cartera', () => {
    const compra = desenvolver(
      comprarActivo({ saldo: 1000, activos: [] }, 'BTCUSDT', 200, 100, 1000),
    )

    expect(valorCartera(compra.cartera, {})).toEqual({
      ok: false,
      error: 'PRECIO_INVALIDO',
    })

    for (const precio of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(
        valorCartera(compra.cartera, { BTCUSDT: precio }),
      ).toEqual({ ok: false, error: 'PRECIO_INVALIDO' })
    }
  })
})

describe('pureza de comprar y mantener', () => {
  it('ninguna función muta la cartera ni los precios de entrada', () => {
    const cartera: Cartera = congelar({
      saldo: 1000,
      activos: [{ simbolo: 'BTCUSDT', cantidad: 2, costoTotal: 200.1 }],
    })
    const copiaCartera: Cartera = {
      saldo: cartera.saldo,
      activos: cartera.activos.map((activo) => ({ ...activo })),
    }
    const precios = congelar({ BTCUSDT: 150 })
    const copiaPrecios = { ...precios }

    const compra = comprarActivo(cartera, 'ETHUSDT', 100, 50, 1000)
    expect(compra.ok).toBe(true)
    if (!compra.ok) return

    expect(compra.valor.cartera).not.toBe(cartera)
    expect(compra.valor.cartera.activos).not.toBe(cartera.activos)
    expect(compra.valor.cartera.activos[0]).not.toBe(cartera.activos[0])

    const venta = venderActivo(cartera, 'BTCUSDT', 1, 150, 2000)
    expect(venta.ok).toBe(true)
    if (!venta.ok) return

    expect(venta.valor.cartera).not.toBe(cartera)
    expect(venta.valor.cartera.activos).not.toBe(cartera.activos)
    expect(venta.valor.cartera.activos[0]).not.toBe(cartera.activos[0])

    const valor = valorCartera(cartera, precios)
    expect(valor.ok).toBe(true)

    expect(cartera).toEqual(copiaCartera)
    expect(precios).toEqual(copiaPrecios)
  })
})

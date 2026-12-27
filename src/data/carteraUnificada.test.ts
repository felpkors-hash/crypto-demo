import { describe, expect, it } from 'vitest'
import {
  CONFIG_POR_DEFECTO,
  comprarActivo,
  precioLiquidacion as precioLiquidacionMotor,
  venderActivo,
} from '../engine'
import type { Lado, Resultado } from '../engine'
import {
  abrirPosicionEnCartera,
  aplicarCompraSpot,
  aplicarVentaSpot,
  cierreParcialEnCartera,
  cerrarPosicionEnCartera,
  crearEstadoCarteraInicial,
  liquidarAutomaticamente,
  liquidarConMarkPrice,
  previsualizarApertura,
  valorarCarteraUnificada,
} from './carteraUnificada'
import type { EstadoCartera } from './carteraUnificada'
import type { PrecioEnVivo } from './tipos'

function desenvolver<T>(
  resultado:
    | Resultado<T>
    | { ok: true; valor: T }
    | { ok: false; error: string },
): T {
  if (!resultado.ok) {
    throw new Error(`Error inesperado: ${resultado.error}`)
  }

  return resultado.valor
}

function abrir(
  estado: EstadoCartera,
  cambios: {
    id?: string
    lado?: Lado
    margin?: number
    leverage?: number
    precio?: number
    timestamp?: number
  } = {},
): EstadoCartera {
  return desenvolver(
    abrirPosicionEnCartera(estado, {
      id: cambios.id ?? 'pos-1',
      lado: cambios.lado ?? 'long',
      margin: cambios.margin ?? 1000,
      leverage: cambios.leverage ?? 10,
      precio: cambios.precio ?? 50_000,
      timestamp: cambios.timestamp ?? 200,
    }),
  ).estado
}

function estadoConSpot(): EstadoCartera {
  const inicial = crearEstadoCarteraInicial()
  const compra = desenvolver(
    comprarActivo(inicial.cartera, 'BTCUSDT', 1000, 50_000, 100),
  )
  return aplicarCompraSpot(inicial, compra)
}

function markPrecio(
  precio: number,
  cambios: Partial<PrecioEnVivo> = {},
): PrecioEnVivo {
  return {
    precio,
    actualizadoEn: 1000,
    estado: 'conectado',
    intentosReconexion: 0,
    ...cambios,
  }
}

describe('estado unificado de cartera', () => {
  it('empieza con 10000 USDT, sin BTC, sin posiciones y sin historial', () => {
    const estado = crearEstadoCarteraInicial()

    expect(estado.cartera).toEqual({ saldo: 10_000, activos: [] })
    expect(estado.posiciones).toEqual([])
    expect(estado.operaciones).toEqual([])
    expect(estado.operacionesApalancadas).toEqual([])
  })

  it('comparte el saldo entre Spot y Apalancamiento sin mutar el estado anterior', () => {
    const trasSpot = estadoConSpot()
    expect(trasSpot.cartera.saldo).toBeCloseTo(8999.5, 10)

    const conLong = abrir(trasSpot, {
      id: 'pos-long',
      margin: 1000,
      leverage: 10,
    })
    expect(conLong.cartera.saldo).toBeCloseTo(7994.5, 10)
    expect(conLong.posiciones).toHaveLength(1)
    expect(conLong.operaciones).toHaveLength(1)
    expect(conLong.operacionesApalancadas).toHaveLength(1)

    const conShort = abrir(conLong, {
      id: 'pos-short',
      lado: 'short',
      margin: 100,
      leverage: 5,
    })
    expect(conShort.cartera.saldo).toBeCloseTo(7894.25, 10)
    expect(conShort.posiciones).toHaveLength(2)
    expect(conShort.operacionesApalancadas[1]).toMatchObject({
      tipo: 'apertura',
      timestamp: 200,
      posicion: { id: 'pos-short', lado: 'short', margin: 100, leverage: 5 },
    })

    expect(trasSpot.cartera.saldo).toBeCloseTo(8999.5, 10)
    expect(trasSpot.posiciones).toEqual([])
    expect(conLong.posiciones).toHaveLength(1)
  })

  it('impide comprar en Spot si el saldo está reservado como margen', () => {
    const conPosicion = abrir(crearEstadoCarteraInicial(), {
      margin: 9995,
      leverage: 1,
    })

    // 9995 de margen + 4,9975 de comisión = 9999,9975; queda 0,0025 USDT.
    expect(conPosicion.cartera.saldo).toBeCloseTo(0.0025, 10)

    const compra = comprarActivo(
      conPosicion.cartera,
      'BTCUSDT',
      1,
      50_000,
      300,
    )
    expect(compra).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })
  })

  it('una venta Spot devuelve saldo y conserva las posiciones apalancadas', () => {
    const conSpotYPosicion = abrir(estadoConSpot())
    const venta = desenvolver(
      venderActivo(
        conSpotYPosicion.cartera,
        'BTCUSDT',
        0.01,
        60_000,
        400,
      ),
    )
    const siguiente = aplicarVentaSpot(conSpotYPosicion, venta)

    expect(siguiente.operaciones).toHaveLength(2)
    expect(siguiente.posiciones).toHaveLength(1)
    expect(siguiente.operacionesApalancadas).toHaveLength(1)
    expect(siguiente.cartera.saldo).toBeCloseTo(
      conSpotYPosicion.cartera.saldo + 599.7,
      10,
    )
  })
})

describe('previsualizar apertura apalancada', () => {
  it('calcula tamaño, cantidad, comisión y precio de liquidación para Long', () => {
    const inicial = crearEstadoCarteraInicial()
    const vista = previsualizarApertura(inicial, {
      lado: 'long',
      margin: 1000,
      leverage: 10,
      precio: 50_000,
    })

    expect(vista.ok).toBe(true)
    if (!vista.ok) return

    expect(vista.valor.notional).toBe(10_000)
    expect(vista.valor.posicion.quantity).toBeCloseTo(0.2, 12)
    expect(vista.valor.comision).toBeCloseTo(5, 12)
    expect(vista.valor.posicion.openFee).toBeCloseTo(5, 12)
    expect(vista.valor.saldoRestante).toBeCloseTo(8995, 10)
    expect(vista.valor.precioLiquidacion).toBeCloseTo(
      (0.2 * 50_000 - 1000) / (0.2 * (1 - 0.005 - 0.0005)),
      8,
    )
    expect(inicial.cartera.saldo).toBe(10_000)
    expect(inicial.posiciones).toEqual([])
  })

  it('calcula el precio de liquidación para Short', () => {
    const vista = previsualizarApertura(crearEstadoCarteraInicial(), {
      lado: 'short',
      margin: 1000,
      leverage: 10,
      precio: 50_000,
    })

    expect(vista.ok).toBe(true)
    if (!vista.ok) return

    expect(vista.valor.precioLiquidacion).toBeCloseTo(
      (1000 + 0.2 * 50_000) / (0.2 * (1 + 0.005 + 0.0005)),
      8,
    )
  })

  it('rechaza margen, apalancamiento, precio y saldo insuficientes', () => {
    const inicial = crearEstadoCarteraInicial()

    for (const margin of [0, -1, Number.NaN, Infinity]) {
      expect(
        previsualizarApertura(inicial, {
          lado: 'long',
          margin,
          leverage: 10,
          precio: 50_000,
        }),
      ).toEqual({ ok: false, error: 'MARGEN_INVALIDO' })
    }

    for (const leverage of [0, 0.5, 100.5, 101, Number.NaN, Infinity]) {
      expect(
        previsualizarApertura(inicial, {
          lado: 'long',
          margin: 100,
          leverage,
          precio: 50_000,
        }),
      ).toEqual({ ok: false, error: 'LEVERAGE_INVALIDO' })
    }

    for (const precio of [0, -1, Number.NaN, Infinity]) {
      expect(
        previsualizarApertura(inicial, {
          lado: 'long',
          margin: 100,
          leverage: 10,
          precio,
        }),
      ).toEqual({ ok: false, error: 'PRECIO_INVALIDO' })
    }

    expect(
      previsualizarApertura(inicial, {
        lado: 'long',
        margin: 10_000,
        leverage: 1,
        precio: 50_000,
      }),
    ).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })
  })
})

describe('abrir posiciones', () => {
  it('descuenta margen y comisión, registra la posición y su apertura', () => {
    const inicial = crearEstadoCarteraInicial()
    const resultado = abrirPosicionEnCartera(inicial, {
      id: 'pos-1',
      lado: 'long',
      margin: 1000,
      leverage: 10,
      precio: 50_000,
      timestamp: 200,
    })

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.saldoRestante).toBeCloseTo(8995, 10)
    expect(resultado.valor.posicion).toMatchObject({
      id: 'pos-1',
      lado: 'long',
      entryPrice: 50_000,
      margin: 1000,
      leverage: 10,
      tipoOrden: 'taker',
      timestamp: 200,
    })
    expect(resultado.valor.posicion.quantity).toBeCloseTo(0.2, 12)
    expect(resultado.valor.posicion.openFee).toBeCloseTo(5, 12)
    expect(resultado.valor.estado.cartera.saldo).toBeCloseTo(8995, 10)
    expect(resultado.valor.estado.posiciones).toEqual([
      resultado.valor.posicion,
    ])
    expect(resultado.valor.estado.operacionesApalancadas).toEqual([
      {
        tipo: 'apertura',
        timestamp: 200,
        posicion: resultado.valor.posicion,
      },
    ])
    expect(inicial.cartera.saldo).toBe(10_000)
    expect(inicial.posiciones).toEqual([])
  })

  it('rechaza identificadores duplicados y errores del motor', () => {
    const conPosicion = abrir(crearEstadoCarteraInicial(), { id: 'pos-1' })

    expect(
      abrirPosicionEnCartera(conPosicion, {
        id: 'pos-1',
        lado: 'long',
        margin: 100,
        leverage: 2,
        precio: 50_000,
        timestamp: 300,
      }),
    ).toEqual({ ok: false, error: 'POSICION_DUPLICADA' })

    expect(
      abrirPosicionEnCartera(crearEstadoCarteraInicial(), {
        id: 'pos-2',
        lado: 'long',
        margin: 100,
        leverage: 101,
        precio: 50_000,
        timestamp: 300,
      }),
    ).toEqual({ ok: false, error: 'LEVERAGE_INVALIDO' })
  })
})

describe('valoración total unificada', () => {
  it('sin precios devuelve el saldo cuando no hay activos ni posiciones', () => {
    const valoracion = valorarCarteraUnificada(
      crearEstadoCarteraInicial(),
      null,
      null,
    )

    expect(valoracion).toEqual({
      valorSpot: 0,
      valorPosiciones: 0,
      gananciaSpotNoRealizada: 0,
      pnlPosiciones: 0,
      valorTotal: 10_000,
    })
  })

  it('suma saldo, valor spot, margen y PnL de cada posición', () => {
    const conSpot = estadoConSpot()
    const conLong = abrir(conSpot, {
      id: 'pos-long',
      margin: 1000,
      leverage: 10,
    })
    const conShort = abrir(conLong, {
      id: 'pos-short',
      lado: 'short',
      margin: 500,
      leverage: 5,
    })

    // Saldo: 10000 - 1000.5 (spot) - 1005 (long) - 501.25 (short) = 7493.25
    // Spot a 60000: 0.02 * 60000 = 1200.
    // Long a mark 55000: PnL = (55000 - 50000) * 0.2 = +1000 -> aporta 2000.
    // Short a mark 55000: qty = 2500 / 50000 = 0.05; PnL = (50000 - 55000) * 0.05 = -250 -> aporta 250.
    const valoracion = valorarCarteraUnificada(conShort, 60_000, 55_000)

    expect(valoracion.valorSpot).toBeCloseTo(1200, 10)
    expect(valoracion.gananciaSpotNoRealizada).toBeCloseTo(199.5, 10)
    expect(valoracion.pnlPosiciones).toBeCloseTo(750, 10)
    expect(valoracion.valorPosiciones).toBeCloseTo(2250, 10)
    expect(valoracion.valorTotal).toBeCloseTo(10_943.25, 10)
  })

  it('cada posición aporta max(0, margen + PnL) y nunca resta', () => {
    const conLong = abrir(crearEstadoCarteraInicial(), {
      id: 'pos-long',
      margin: 1000,
      leverage: 10,
    })

    // Pérdida de 1000: margen + PnL = 0.
    const enCero = valorarCarteraUnificada(conLong, null, 45_000)
    expect(enCero.pnlPosiciones).toBeCloseTo(-1000, 10)
    expect(enCero.valorPosiciones).toBe(0)
    expect(enCero.valorTotal).toBeCloseTo(8995, 10)

    // Pérdida mayor que el margen: la posición aporta 0, no un valor negativo.
    const enPerdida = valorarCarteraUnificada(conLong, null, 40_000)
    expect(enPerdida.pnlPosiciones).toBeCloseTo(-2000, 10)
    expect(enPerdida.valorPosiciones).toBe(0)
    expect(enPerdida.valorTotal).toBeCloseTo(8995, 10)
    expect(enPerdida.valorTotal).toBeGreaterThanOrEqual(0)
  })

  it('valora también posiciones Short en ganancia y en pérdida', () => {
    const conShort = abrir(crearEstadoCarteraInicial(), {
      id: 'pos-short',
      lado: 'short',
      margin: 1000,
      leverage: 10,
    })

    const enGanancia = valorarCarteraUnificada(conShort, null, 45_000)
    expect(enGanancia.pnlPosiciones).toBeCloseTo(1000, 10)
    expect(enGanancia.valorTotal).toBeCloseTo(10_995, 10)

    const enPerdida = valorarCarteraUnificada(conShort, null, 56_000)
    expect(enPerdida.pnlPosiciones).toBeCloseTo(-1200, 10)
    expect(enPerdida.valorPosiciones).toBe(0)
    expect(enPerdida.valorTotal).toBeCloseTo(8995, 10)
  })

  it('devuelve total nulo si falta un precio necesario', () => {
    const conSpot = estadoConSpot()
    expect(valorarCarteraUnificada(conSpot, null, null).valorTotal).toBeNull()

    const conPosicion = abrir(crearEstadoCarteraInicial())
    const sinMark = valorarCarteraUnificada(conPosicion, 50_000, null)
    expect(sinMark.valorSpot).toBe(0)
    expect(sinMark.valorPosiciones).toBeNull()
    expect(sinMark.valorTotal).toBeNull()

    const conPrecios = valorarCarteraUnificada(conPosicion, 50_000, 50_000)
    expect(conPrecios.valorTotal).toBeCloseTo(9995, 10)
  })
})

describe('cierre total de posiciones', () => {
  it('cierra un Long con ganancia, devuelve el monto y registra la operación', () => {
    const conPosicion = abrir(crearEstadoCarteraInicial())
    const resultado = cerrarPosicionEnCartera(
      conPosicion,
      'pos-1',
      55_000,
      300,
    )

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.evento.tipo).toBe('cierre')
    const cierre = resultado.valor.evento
    if (cierre.tipo !== 'cierre') return

    expect(cierre.resultado.pnlBruto).toBeCloseTo(1000, 10)
    expect(cierre.resultado.closeFee).toBeCloseTo(5.5, 10)
    expect(cierre.resultado.montoDevuelto).toBeCloseTo(1994.5, 10)
    expect(cierre.resultado.pnlNeto).toBeCloseTo(989.5, 10)
    expect(resultado.valor.estado.cartera.saldo).toBeCloseTo(10_989.5, 10)
    expect(resultado.valor.estado.posiciones).toEqual([])
    expect(resultado.valor.estado.operacionesApalancadas).toHaveLength(2)
    expect(resultado.valor.estado.operacionesApalancadas[1]).toMatchObject({
      tipo: 'cierre',
      timestamp: 300,
      posicion: { id: 'pos-1' },
      resultado: { precio: 55_000 },
    })
    expect(conPosicion.posiciones).toHaveLength(1)
    expect(conPosicion.cartera.saldo).toBeCloseTo(8995, 10)
  })

  it('cierra un Short con ganancia', () => {
    const conShort = abrir(crearEstadoCarteraInicial(), {
      lado: 'short',
    })
    const resultado = cerrarPosicionEnCartera(
      conShort,
      'pos-1',
      45_000,
      300,
    )

    expect(resultado.ok).toBe(true)
    if (!resultado.ok || resultado.valor.evento.tipo !== 'cierre') return

    expect(resultado.valor.evento.resultado.pnlBruto).toBeCloseTo(1000, 10)
    expect(resultado.valor.evento.resultado.closeFee).toBeCloseTo(4.5, 10)
    expect(resultado.valor.evento.resultado.montoDevuelto).toBeCloseTo(
      1995.5,
      10,
    )
    expect(resultado.valor.estado.cartera.saldo).toBeCloseTo(10_990.5, 10)
    expect(resultado.valor.estado.posiciones).toEqual([])
  })

  it('no permite cerrar dos veces la misma posición ni una inexistente', () => {
    const conPosicion = abrir(crearEstadoCarteraInicial())
    const primerCierre = cerrarPosicionEnCartera(
      conPosicion,
      'pos-1',
      55_000,
      300,
    )

    expect(primerCierre.ok).toBe(true)
    if (!primerCierre.ok) return

    const segundoCierre = cerrarPosicionEnCartera(
      primerCierre.valor.estado,
      'pos-1',
      56_000,
      400,
    )
    expect(segundoCierre).toEqual({
      ok: false,
      error: 'POSICION_NO_ENCONTRADA',
    })
    expect(
      cerrarPosicionEnCartera(conPosicion, 'no-existe', 55_000, 300),
    ).toEqual({ ok: false, error: 'POSICION_NO_ENCONTRADA' })
  })

  it('liquida y explica si el motor devuelve POSICION_DEBE_LIQUIDARSE al cerrar', () => {
    const conPosicion = abrir(crearEstadoCarteraInicial())
    const resultado = cerrarPosicionEnCartera(
      conPosicion,
      'pos-1',
      45_000,
      300,
    )

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.evento.tipo).toBe('liquidacion')
    if (resultado.valor.evento.tipo !== 'liquidacion') return

    const liquidacion = resultado.valor.evento.liquidacion
    expect(liquidacion.origen).toBe('intento-cierre')
    expect(liquidacion.precioMark).toBe(45_000)
    expect(liquidacion.precioLiquidacion).toBeCloseTo(
      precioLiquidacionMotor(conPosicion.posiciones[0], CONFIG_POR_DEFECTO),
      8,
    )
    expect(liquidacion.resultado.montoDevuelto).toBe(0)
    expect(liquidacion.resultado.pnlNeto).toBeCloseTo(-1005, 10)
    expect(resultado.valor.estado.posiciones).toEqual([])
    expect(resultado.valor.estado.cartera.saldo).toBeCloseTo(8995, 10)
    expect(resultado.valor.estado.operacionesApalancadas).toHaveLength(2)
    expect(resultado.valor.estado.operacionesApalancadas[1]).toMatchObject({
      tipo: 'liquidacion',
      origen: 'intento-cierre',
      precioMark: 45_000,
      timestamp: 300,
    })
    expect(conPosicion.posiciones).toHaveLength(1)
    expect(conPosicion.operacionesApalancadas).toHaveLength(1)

    const segundoIntento = cerrarPosicionEnCartera(
      resultado.valor.estado,
      'pos-1',
      44_000,
      400,
    )
    expect(segundoIntento).toEqual({
      ok: false,
      error: 'POSICION_NO_ENCONTRADA',
    })
  })
})

describe('cierre parcial de posiciones', () => {
  it('cierra la fracción indicada, actualiza la posición restante y suma el saldo', () => {
    const conPosicion = abrir(crearEstadoCarteraInicial())
    const resultado = cierreParcialEnCartera(
      conPosicion,
      'pos-1',
      0.5,
      55_000,
      300,
    )

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.evento.tipo).toBe('cierre-parcial')
    if (resultado.valor.evento.tipo !== 'cierre-parcial') return

    const { resultado: cierre, posicionRestante } = resultado.valor.evento
    expect(cierre.pnlBruto).toBeCloseTo(500, 10)
    expect(cierre.closeFee).toBeCloseTo(2.75, 10)
    expect(cierre.montoDevuelto).toBeCloseTo(997.25, 10)
    expect(cierre.pnlNeto).toBeCloseTo(494.75, 10)
    expect(posicionRestante.id).toBe('pos-1')
    expect(posicionRestante.margin).toBeCloseTo(500, 10)
    expect(posicionRestante.quantity).toBeCloseTo(0.1, 12)
    expect(posicionRestante.openFee).toBeCloseTo(2.5, 10)
    expect(resultado.valor.estado.posiciones).toHaveLength(1)
    expect(resultado.valor.estado.posiciones[0].margin).toBeCloseTo(500, 10)
    expect(resultado.valor.estado.cartera.saldo).toBeCloseTo(9992.25, 10)
    expect(resultado.valor.estado.operacionesApalancadas).toHaveLength(2)
    expect(resultado.valor.estado.operacionesApalancadas[1]).toMatchObject({
      tipo: 'cierre-parcial',
      fraccion: 0.5,
      timestamp: 300,
    })
    expect(conPosicion.posiciones[0].margin).toBe(1000)

    const cierreRestante = cerrarPosicionEnCartera(
      resultado.valor.estado,
      'pos-1',
      55_000,
      400,
    )
    expect(cierreRestante.ok).toBe(true)
    if (!cierreRestante.ok) return

    expect(cierreRestante.valor.estado.posiciones).toEqual([])
    expect(resultado.valor.estado.posiciones).toHaveLength(1)
  })

  it('rechaza fracciones inválidas y posiciones inexistentes', () => {
    const conPosicion = abrir(crearEstadoCarteraInicial())

    for (const fraccion of [0, 1, -0.25, 1.5, Number.NaN, Infinity]) {
      expect(
        cierreParcialEnCartera(conPosicion, 'pos-1', fraccion, 55_000, 300),
      ).toEqual({ ok: false, error: 'FRACCION_INVALIDA' })
    }

    expect(
      cierreParcialEnCartera(conPosicion, 'no-existe', 0.5, 55_000, 300),
    ).toEqual({ ok: false, error: 'POSICION_NO_ENCONTRADA' })
  })

  it('liquida toda la posición si el cierre parcial detecta POSICION_DEBE_LIQUIDARSE', () => {
    const conPosicion = abrir(crearEstadoCarteraInicial())
    const resultado = cierreParcialEnCartera(
      conPosicion,
      'pos-1',
      0.25,
      45_000,
      300,
    )

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.evento.tipo).toBe('liquidacion')
    if (resultado.valor.evento.tipo !== 'liquidacion') return
    expect(resultado.valor.evento.liquidacion.origen).toBe('intento-cierre')
    expect(resultado.valor.estado.posiciones).toEqual([])
    expect(resultado.valor.estado.cartera.saldo).toBeCloseTo(8995, 10)
    expect(resultado.valor.estado.operacionesApalancadas).toHaveLength(2)
    expect(resultado.valor.estado.operacionesApalancadas[1].tipo).toBe(
      'liquidacion',
    )
  })
})

describe('liquidación automática', () => {
  it('liquida solo las posiciones que alcanzan el precio de liquidación', () => {
    const conLong = abrir(crearEstadoCarteraInicial(), {
      id: 'pos-long',
      lado: 'long',
    })
    const conAmbas = abrir(conLong, {
      id: 'pos-short',
      lado: 'short',
    })

    const resultado = liquidarAutomaticamente(conAmbas, 55_000, 300)

    expect(resultado.liquidadas).toHaveLength(1)
    const liquidada = resultado.liquidadas[0]
    expect(liquidada.tipo).toBe('liquidacion')
    expect(liquidada.posicion.id).toBe('pos-short')
    expect(liquidada.origen).toBe('automatica')
    expect(liquidada.precioMark).toBe(55_000)
    expect(liquidada.precioLiquidacion).toBeCloseTo(
      (1000 + 0.2 * 50_000) / (0.2 * (1 + 0.005 + 0.0005)),
      8,
    )
    expect(liquidada.resultado.montoDevuelto).toBe(0)
    expect(liquidada.resultado.pnlNeto).toBeCloseTo(-1005, 10)
    expect(resultado.estado.posiciones.map((p) => p.id)).toEqual(['pos-long'])
    expect(resultado.estado.cartera.saldo).toBeCloseTo(conAmbas.cartera.saldo, 10)
    expect(resultado.estado.cartera.saldo).toBeGreaterThanOrEqual(0)
    expect(resultado.estado.operacionesApalancadas).toHaveLength(3)
    expect(
      resultado.estado.operacionesApalancadas.at(-1),
    ).toMatchObject({
      tipo: 'liquidacion',
      timestamp: 300,
      origen: 'automatica',
      posicion: { id: 'pos-short', lado: 'short' },
    })
    expect(conAmbas.posiciones).toHaveLength(2)
    expect(conAmbas.operacionesApalancadas).toHaveLength(2)
  })

  it('no duplica liquidaciones si se evalúa varias veces el mismo mark price', () => {
    const conShort = abrir(crearEstadoCarteraInicial(), {
      id: 'pos-short',
      lado: 'short',
    })

    const primera = liquidarAutomaticamente(conShort, 55_000, 300)
    expect(primera.liquidadas).toHaveLength(1)

    const segunda = liquidarAutomaticamente(primera.estado, 55_000, 301)
    expect(segunda.liquidadas).toEqual([])
    expect(segunda.estado).toBe(primera.estado)
    expect(
      segunda.estado.operacionesApalancadas.filter(
        (operacion) => operacion.tipo === 'liquidacion',
      ),
    ).toHaveLength(1)

    // Una posición ya liquidada no puede cerrarse después.
    expect(
      cerrarPosicionEnCartera(segunda.estado, 'pos-short', 50_000, 400),
    ).toEqual({ ok: false, error: 'POSICION_NO_ENCONTRADA' })
  })

  it('no vuelve a liquidar ni a operar tras un cierre total', () => {
    const conPosicion = abrir(crearEstadoCarteraInicial())
    const cierre = cerrarPosicionEnCartera(conPosicion, 'pos-1', 55_000, 300)

    expect(cierre.ok).toBe(true)
    if (!cierre.ok) return

    const liquidacion = liquidarAutomaticamente(
      cierre.valor.estado,
      1,
      400,
    )
    expect(liquidacion.liquidadas).toEqual([])
    expect(cierre.valor.estado.operacionesApalancadas).toHaveLength(2)
  })

  it('no liquida si el mark price está desconectado, ausente o desactualizado', () => {
    const conPosicion = abrir(crearEstadoCarteraInicial(), {
      lado: 'short',
    })

    const desconectado = liquidarConMarkPrice(
      conPosicion,
      markPrecio(55_000, { estado: 'desconectado' }),
      2000,
    )
    expect(desconectado.liquidadas).toEqual([])
    expect(desconectado.bloqueo).toBe('sin-conexion')
    expect(desconectado.estado.posiciones).toHaveLength(1)

    const reconectando = liquidarConMarkPrice(
      conPosicion,
      markPrecio(55_000, { estado: 'reconectando' }),
      2000,
    )
    expect(reconectando.liquidadas).toEqual([])
    expect(reconectando.bloqueo).toBe('sin-conexion')

    const sinPrecio = liquidarConMarkPrice(
      conPosicion,
      markPrecio(55_000, { precio: null, actualizadoEn: null }),
      2000,
    )
    expect(sinPrecio.liquidadas).toEqual([])
    expect(sinPrecio.bloqueo).toBe('sin-precio')

    const desactualizado = liquidarConMarkPrice(
      conPosicion,
      markPrecio(55_000, { actualizadoEn: 1000 }),
      11_001,
    )
    expect(desactualizado.liquidadas).toEqual([])
    expect(desactualizado.bloqueo).toBe('precio-desactualizado')
    expect(desactualizado.estado.posiciones).toHaveLength(1)

    const valido = liquidarConMarkPrice(
      conPosicion,
      markPrecio(55_000, { actualizadoEn: 1000 }),
      2000,
    )
    expect(valido.bloqueo).toBeNull()
    expect(valido.liquidadas).toHaveLength(1)
    expect(valido.estado.posiciones).toEqual([])

    const justoEnLimite = liquidarConMarkPrice(
      conPosicion,
      markPrecio(55_000, { actualizadoEn: 1000 }),
      11_000,
    )
    expect(justoEnLimite.bloqueo).toBeNull()
    expect(justoEnLimite.liquidadas).toHaveLength(1)
  })
})

import { describe, expect, it } from 'vitest'
import {
  CONFIG_POR_DEFECTO,
  abrirPosicion,
  calcularPnL,
  cerrarPosicion,
  cierreParcial,
  evaluarLiquidaciones,
  liquidarPosicion,
  precioLiquidacion,
  verificarLiquidacion,
} from './index'
import type { Configuracion, DatosApertura, Posicion } from './index'

const CONFIG: Configuracion = {
  makerFeeRate: 0.0002,
  takerFeeRate: 0.0005,
  maintenanceMarginRate: 0.005,
  maxLeverage: 100,
}

const DATOS_LONG: DatosApertura = {
  id: 'pos-long',
  simbolo: 'BTCUSDT',
  lado: 'long',
  precio: 100,
  margin: 100,
  leverage: 10,
  tipoOrden: 'taker',
  saldoDisponible: 1000,
  timestamp: 1000,
}

const DATOS_SHORT: DatosApertura = {
  ...DATOS_LONG,
  id: 'pos-short',
  lado: 'short',
  leverage: 5,
}

function datosLong(cambios: Partial<DatosApertura> = {}): DatosApertura {
  return { ...DATOS_LONG, ...cambios }
}

function abrir(
  datos: DatosApertura,
  config: Configuracion = CONFIG,
): { posicion: Posicion; saldoRestante: number } {
  const resultado = abrirPosicion(datos, config)

  if (!resultado.ok) {
    throw new Error(`No se pudo abrir la posición: ${resultado.error}`)
  }

  return resultado.valor
}

function abrirLong(config: Configuracion = CONFIG): Posicion {
  return abrir(DATOS_LONG, config).posicion
}

function abrirShort(config: Configuracion = CONFIG): Posicion {
  return abrir(DATOS_SHORT, config).posicion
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

describe('apertura de posición', () => {
  it('abre el Long de ejemplo con comisión taker sobre el notional', () => {
    const resultado = abrirPosicion(DATOS_LONG, CONFIG)

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.posicion.quantity).toBeCloseTo(10, 10)
    expect(resultado.valor.posicion.openFee).toBeCloseTo(0.5, 10)
    expect(resultado.valor.saldoRestante).toBeCloseTo(899.5, 10)
    expect(resultado.valor.posicion.entryPrice).toBe(100)
    expect(resultado.valor.posicion.margin).toBe(100)
    expect(resultado.valor.posicion.leverage).toBe(10)
  })

  it('abre el Short 5x de ejemplo', () => {
    const resultado = abrirPosicion(DATOS_SHORT, CONFIG)

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.posicion.quantity).toBeCloseTo(5, 10)
    expect(resultado.valor.posicion.openFee).toBeCloseTo(0.25, 10)
    expect(resultado.valor.saldoRestante).toBeCloseTo(899.75, 10)
  })

  it('permite el apalancamiento mínimo de 1 y el máximo de 100', () => {
    expect(abrirPosicion(datosLong({ leverage: 1 }), CONFIG).ok).toBe(true)
    expect(abrirPosicion(datosLong({ leverage: 100 }), CONFIG).ok).toBe(true)
  })

  it('usa la tarifa maker cuando la orden de apertura es maker', () => {
    const apertura = abrir(datosLong({ tipoOrden: 'maker' }))

    expect(apertura.posicion.openFee).toBeCloseTo(0.2, 10)
    expect(apertura.saldoRestante).toBeCloseTo(899.8, 10)

    const cierre = cerrarPosicion(
      apertura.posicion,
      100,
      'maker',
      CONFIG,
      2000,
    )

    expect(cierre.ok).toBe(true)
    if (!cierre.ok) return

    expect(cierre.valor.closeFee).toBeCloseTo(0.2, 10)
    expect(cierre.valor.pnlNeto).toBeCloseTo(-0.4, 10)
  })

  it('respeta una configuración personalizada de comisiones y mantenimiento', () => {
    const configPersonalizada: Configuracion = {
      makerFeeRate: 0.001,
      takerFeeRate: 0.002,
      maintenanceMarginRate: 0.01,
      maxLeverage: 20,
    }

    const apertura = abrir(datosLong({ leverage: 20 }), configPersonalizada)
    expect(apertura.posicion.openFee).toBeCloseTo(4, 10)
    expect(apertura.saldoRestante).toBeCloseTo(896, 10)

    expect(
      abrirPosicion(datosLong({ leverage: 21 }), configPersonalizada),
    ).toEqual({ ok: false, error: 'LEVERAGE_INVALIDO' })
  })

  it('exporta la configuración por defecto indicada en AGENTS.md', () => {
    expect(CONFIG_POR_DEFECTO).toEqual(CONFIG)
  })
})

describe('PnL y liquidación', () => {
  it('calcula el PnL bruto de un Long', () => {
    const posicion = abrirLong()

    expect(calcularPnL(posicion, 110)).toBeCloseTo(100, 10)
    expect(calcularPnL(posicion, 90)).toBeCloseTo(-100, 10)
  })

  it('calcula el PnL bruto de un Short', () => {
    const posicion = abrirShort()

    expect(calcularPnL(posicion, 90)).toBeCloseTo(50, 10)
    expect(calcularPnL(posicion, 110)).toBeCloseTo(-50, 10)
  })

  it('calcula el precio de liquidación del Long y verifica sus umbrales', () => {
    const posicion = abrirLong()

    expect(precioLiquidacion(posicion, CONFIG)).toBeCloseTo(90.497738, 4)
    expect(verificarLiquidacion(posicion, 90.5, CONFIG)).toBe(false)
    expect(verificarLiquidacion(posicion, 90.49, CONFIG)).toBe(true)
  })

  it('calcula el precio de liquidación del Short y verifica sus umbrales', () => {
    const posicion = abrirShort()

    expect(precioLiquidacion(posicion, CONFIG)).toBeCloseTo(119.34361, 4)
    expect(verificarLiquidacion(posicion, 119.33, CONFIG)).toBe(false)
    expect(verificarLiquidacion(posicion, 119.35, CONFIG)).toBe(true)
  })

  it.each([
    0,
    -1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ])(
    'verificarLiquidacion devuelve false con markPrice inválido (%s)',
    (markPrice) => {
      expect(verificarLiquidacion(abrirLong(), markPrice, CONFIG)).toBe(false)
      expect(verificarLiquidacion(abrirShort(), markPrice, CONFIG)).toBe(false)
    },
  )

  it('al liquidar el Long devuelve montoDevuelto 0 y pnlNeto -100.5', () => {
    const resultado = liquidarPosicion(abrirLong(), 2000)

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.montoDevuelto).toBe(0)
    expect(resultado.valor.pnlNeto).toBeCloseTo(-100.5, 10)
    expect(resultado.valor.timestamp).toBe(2000)
  })
})

describe('cierre de posición', () => {
  it('cierra el Short de ejemplo a 90 con los importes esperados', () => {
    const resultado = cerrarPosicion(
      abrirShort(),
      90,
      'taker',
      CONFIG,
      2000,
    )

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.pnlBruto).toBeCloseTo(50, 10)
    expect(resultado.valor.closeFee).toBeCloseTo(0.225, 10)
    expect(resultado.valor.montoDevuelto).toBeCloseTo(149.775, 10)
    expect(resultado.valor.pnlNeto).toBeCloseTo(49.525, 10)
  })

  it('abrir y cerrar el Long a 100 da un pnlNeto de -1', () => {
    const resultado = cerrarPosicion(
      abrirLong(),
      100,
      'taker',
      CONFIG,
      2000,
    )

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.closeFee).toBeCloseTo(0.5, 10)
    expect(resultado.valor.montoDevuelto).toBeCloseTo(99.5, 10)
    expect(resultado.valor.pnlNeto).toBeCloseTo(-1, 10)
  })

  it('rechaza cerrar si el precio corresponde a liquidación', () => {
    const posicion = abrirLong()

    expect(cerrarPosicion(posicion, 90.49, 'taker', CONFIG, 2000)).toEqual({
      ok: false,
      error: 'POSICION_DEBE_LIQUIDARSE',
    })
  })
})

describe('cierre parcial', () => {
  it('cierra el 50% del Long a 110 y conserva el resto con el mismo precio de liquidación', () => {
    const posicion = abrirLong()
    const precioLiqOriginal = precioLiquidacion(posicion, CONFIG)
    const resultado = cierreParcial(
      posicion,
      0.5,
      110,
      'taker',
      CONFIG,
      3000,
    )

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.resultado.pnlBruto).toBeCloseTo(50, 10)
    expect(resultado.valor.resultado.closeFee).toBeCloseTo(0.275, 10)
    expect(resultado.valor.resultado.montoDevuelto).toBeCloseTo(99.725, 10)
    expect(resultado.valor.resultado.pnlNeto).toBeCloseTo(49.475, 10)

    const restante = resultado.valor.posicionRestante
    expect(restante.margin).toBeCloseTo(50, 10)
    expect(restante.quantity).toBeCloseTo(5, 10)
    expect(restante.openFee).toBeCloseTo(0.25, 10)
    expect(restante.entryPrice).toBe(100)
    expect(precioLiquidacion(restante, CONFIG)).toBeCloseTo(
      precioLiqOriginal,
      10,
    )
  })

  it('rechaza el cierre parcial si el precio corresponde a liquidación', () => {
    expect(
      cierreParcial(abrirLong(), 0.5, 90.49, 'taker', CONFIG, 3000),
    ).toEqual({ ok: false, error: 'POSICION_DEBE_LIQUIDARSE' })
  })
})

describe('hueco de precio (gap)', () => {
  it('con el Long a 50 verifica liquidación, rechaza el cierre y liquida devolviendo 0', () => {
    const posicion = abrirLong()

    expect(verificarLiquidacion(posicion, 50, CONFIG)).toBe(true)

    expect(cerrarPosicion(posicion, 50, 'taker', CONFIG, 2000)).toEqual({
      ok: false,
      error: 'POSICION_DEBE_LIQUIDARSE',
    })

    const liquidacion = liquidarPosicion(posicion, 2000)
    expect(liquidacion.ok).toBe(true)
    if (!liquidacion.ok) return

    expect(liquidacion.valor.montoDevuelto).toBe(0)
    expect(liquidacion.valor.montoDevuelto).toBeGreaterThanOrEqual(0)
    expect(liquidacion.valor.pnlNeto).toBeCloseTo(-100.5, 10)
  })

  it('el Short con un gap alcista a 200 también liquida devolviendo 0', () => {
    const posicion = abrirShort()

    expect(verificarLiquidacion(posicion, 200, CONFIG)).toBe(true)

    const liquidacion = liquidarPosicion(posicion, 2000)
    expect(liquidacion.ok).toBe(true)
    if (!liquidacion.ok) return

    expect(liquidacion.valor.montoDevuelto).toBe(0)
    expect(liquidacion.valor.pnlNeto).toBeCloseTo(-100.25, 10)
  })
})

describe('validaciones', () => {
  it('rechaza un saldo que cubre el margen pero no la comisión de apertura', () => {
    expect(
      abrirPosicion(datosLong({ saldoDisponible: 100 }), CONFIG),
    ).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })

    expect(
      abrirPosicion(datosLong({ saldoDisponible: 100.499999 }), CONFIG),
    ).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })

    const justo = abrirPosicion(datosLong({ saldoDisponible: 100.5 }), CONFIG)
    expect(justo.ok).toBe(true)
    if (!justo.ok) return
    expect(justo.valor.saldoRestante).toBeCloseTo(0, 10)
  })

  it('rechaza saldos negativos o no finitos con SALDO_INSUFICIENTE', () => {
    for (const saldoDisponible of [
      -1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
    ]) {
      expect(
        abrirPosicion(datosLong({ saldoDisponible }), CONFIG),
      ).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })
    }
  })

  it.each([0, -10, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'rechaza un margen inválido (%s) con MARGEN_INVALIDO',
    (margin) => {
      expect(abrirPosicion(datosLong({ margin }), CONFIG)).toEqual({
        ok: false,
        error: 'MARGEN_INVALIDO',
      })
    },
  )

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'rechaza un precio de apertura inválido (%s) con PRECIO_INVALIDO',
    (precio) => {
      expect(abrirPosicion(datosLong({ precio }), CONFIG)).toEqual({
        ok: false,
        error: 'PRECIO_INVALIDO',
      })
    },
  )

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])(
    'rechaza un precio de cierre inválido (%s) con PRECIO_INVALIDO',
    (precio) => {
      const posicion = abrirLong()

      expect(cerrarPosicion(posicion, precio, 'taker', CONFIG, 2000)).toEqual(
        { ok: false, error: 'PRECIO_INVALIDO' },
      )
      expect(
        cierreParcial(posicion, 0.5, precio, 'taker', CONFIG, 2000),
      ).toEqual({ ok: false, error: 'PRECIO_INVALIDO' })
    },
  )

  it.each([
    0,
    -1,
    0.5,
    100.01,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ])(
    'rechaza un apalancamiento inválido (%s) con LEVERAGE_INVALIDO',
    (leverage) => {
      expect(abrirPosicion(datosLong({ leverage }), CONFIG)).toEqual({
        ok: false,
        error: 'LEVERAGE_INVALIDO',
      })
    },
  )

  it.each([
    0,
    1,
    -0.1,
    1.1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ])(
    'rechaza una fracción inválida (%s) con FRACCION_INVALIDA',
    (fraccion) => {
      expect(
        cierreParcial(abrirLong(), fraccion, 110, 'taker', CONFIG, 3000),
      ).toEqual({ ok: false, error: 'FRACCION_INVALIDA' })
    },
  )
})

describe('evaluarLiquidaciones', () => {
  it('liquida solo las posiciones que verificarLiquidacion indica', () => {
    const longLiquidable = abrirLong()
    const longEstable = abrir(datosLong({ id: 'pos-long-2', precio: 80 })).posicion
    const shortEstable = abrirShort()
    const posiciones = congelar([longLiquidable, longEstable, shortEstable])

    expect(verificarLiquidacion(longLiquidable, 90.49, CONFIG)).toBe(true)
    expect(verificarLiquidacion(longEstable, 90.49, CONFIG)).toBe(false)
    expect(verificarLiquidacion(shortEstable, 90.49, CONFIG)).toBe(false)

    const resultado = evaluarLiquidaciones(posiciones, 90.49, CONFIG, 5000)

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor).toHaveLength(1)
    expect(resultado.valor[0].posicionId).toBe('pos-long')
    expect(resultado.valor[0].timestamp).toBe(5000)
    expect(resultado.valor[0].montoDevuelto).toBe(0)
    expect(resultado.valor[0].pnlNeto).toBeCloseTo(-100.5, 10)
    expect(posiciones).toHaveLength(3)
    expect(longLiquidable.id).toBe('pos-long')
  })

  it.each([
    0,
    -1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ])('con un markPrice inválido (%s) no liquida nada', (markPrice) => {
    const posiciones = congelar([abrirLong(), abrirShort()])

    const resultado = evaluarLiquidaciones(posiciones, markPrice, CONFIG, 5000)

    expect(resultado).toEqual({ ok: true, valor: [] })
    expect(posiciones).toHaveLength(2)
  })
})

describe('pureza', () => {
  it('ninguna función muta sus entradas', () => {
    const datos = congelar(datosLong())
    const config = congelar({ ...CONFIG })
    const copiaDatos = { ...datos }
    const copiaConfig = { ...config }

    const apertura = abrirPosicion(datos, config)
    expect(apertura.ok).toBe(true)
    if (!apertura.ok) return

    const posicion = congelar(apertura.valor.posicion)
    const copiaPosicion = { ...posicion }

    calcularPnL(posicion, 110)
    precioLiquidacion(posicion, config)
    verificarLiquidacion(posicion, 110, config)
    liquidarPosicion(posicion, 2000)
    cerrarPosicion(posicion, 110, 'taker', config, 2000)

    const parcial = cierreParcial(posicion, 0.5, 110, 'taker', config, 3000)
    expect(parcial.ok).toBe(true)
    if (!parcial.ok) return

    expect(parcial.valor.posicionRestante).not.toBe(posicion)
    expect(parcial.valor.resultado).not.toBe(posicion)
    expect(posicion).toEqual(copiaPosicion)
    expect(datos).toEqual(copiaDatos)
    expect(config).toEqual(copiaConfig)
    expect(apertura.valor.posicion).not.toBe(datos)
  })
})

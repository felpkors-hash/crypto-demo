import { describe, expect, it } from 'vitest'
import { abrirPosicion, calcularPnL, CONFIG_POR_DEFECTO } from './motor'
import { comprarActivo, valorCartera } from './cartera'
import { proyectarEscenarioCfd } from './proyeccionCfd'
import type { EntradaProyeccionCfd } from './proyeccionCfd-tipos'

function crearEntrada(
  cambios: Partial<EntradaProyeccionCfd> = {},
): EntradaProyeccionCfd {
  return {
    simbolo: 'BTCUSDT',
    moneda: 'USDT',
    direccion: 'long',
    precioEntradaReferencia: 100,
    precioSalidaHipotetico: 110,
    margenSimulado: 100,
    apalancamiento: 10,
    horizonteHoras: 48,
    costos: {
      tasaComisionApertura: 0,
      tasaComisionCierre: 0,
      tasaFinanciacionDiaria: 0,
    },
    versionModelo: 'cfd-educativo-v1',
    ...cambios,
  }
}

describe('proyectarEscenarioCfd', () => {
  it('calcula exposición y PnL bruto Long de forma condicional', () => {
    const resultado = proyectarEscenarioCfd(crearEntrada())

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.exposicion.notionalApertura).toBe(1000)
    expect(resultado.valor.exposicion.cantidad).toBe(10)
    expect(resultado.valor.exposicion.notionalSalida).toBe(1100)
    expect(resultado.valor.pnlBruto).toBeCloseTo(100, 12)
    expect(resultado.valor.pnlNeto).toBeCloseTo(100, 12)
    expect(resultado.valor.capitalFinalHipotetico).toBeCloseTo(200, 12)
    expect(resultado.valor.retornoSobreMargen).toBeCloseTo(1, 12)
  })

  it('calcula PnL Short con el signo opuesto al movimiento de precio', () => {
    const resultado = proyectarEscenarioCfd(
      crearEntrada({ direccion: 'short', precioSalidaHipotetico: 90 }),
    )

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.pnlBruto).toBeCloseTo(100, 12)
    expect(resultado.valor.exposicion.notionalSalida).toBe(900)
  })

  it('resta comisiones de entrada/salida y financiación lineal declarada', () => {
    const resultado = proyectarEscenarioCfd(
      crearEntrada({
        costos: {
          tasaComisionApertura: 0.001,
          tasaComisionCierre: 0.002,
          tasaFinanciacionDiaria: 0.00024,
        },
      }),
    )

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.costos.comisionApertura).toBeCloseTo(1, 12)
    expect(resultado.valor.costos.comisionCierre).toBeCloseTo(2.2, 12)
    expect(resultado.valor.costos.financiacion).toBeCloseTo(0.48, 12)
    expect(resultado.valor.costos.total).toBeCloseTo(3.68, 12)
    expect(resultado.valor.pnlNeto).toBeCloseTo(96.32, 12)
  })

  it('permite pérdidas hipotéticas mayores que el margen sin simular protecciones', () => {
    const resultado = proyectarEscenarioCfd(
      crearEntrada({ direccion: 'long', precioSalidaHipotetico: 1 }),
    )

    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return

    expect(resultado.valor.pnlNeto).toBe(-990)
    expect(resultado.valor.capitalFinalHipotetico).toBe(-890)
  })

  it.each([
    [{ simbolo: 123 }, 'SIMBOLO_INVALIDO'],
    [{ moneda: null }, 'MONEDA_INVALIDA'],
    [{ precioEntradaReferencia: 0 }, 'PRECIO_ENTRADA_INVALIDO'],
    [{ precioSalidaHipotetico: -1 }, 'PRECIO_SALIDA_INVALIDO'],
    [{ margenSimulado: 0 }, 'MARGEN_INVALIDO'],
    [{ margenSimulado: -1 }, 'MARGEN_INVALIDO'],
    [{ apalancamiento: 0 }, 'APALANCAMIENTO_INVALIDO'],
    [{ apalancamiento: 101 }, 'APALANCAMIENTO_INVALIDO'],
    [{ horizonteHoras: 0 }, 'HORIZONTE_INVALIDO'],
    [{ horizonteHoras: 8761 }, 'HORIZONTE_INVALIDO'],
    [{ costos: { tasaComisionApertura: -0.01, tasaComisionCierre: 0, tasaFinanciacionDiaria: 0 } }, 'COSTOS_INVALIDOS'],
    [{ costos: { tasaComisionApertura: 0, tasaComisionCierre: 0, tasaFinanciacionDiaria: 1.01 } }, 'COSTOS_INVALIDOS'],
    [{ versionModelo: '   ' }, 'VERSION_MODELO_INVALIDA'],
  ] as const)('rechaza entradas fuera de rango: %o', (cambios, error) => {
    const resultado = proyectarEscenarioCfd(
      crearEntrada(cambios as Partial<EntradaProyeccionCfd>),
    )

    expect(resultado).toEqual({ ok: false, error })
  })

  it('rechaza precisión superior al contrato de entrada', () => {
    const resultado = proyectarEscenarioCfd(
      crearEntrada({ precioEntradaReferencia: 100.0000000000001 }),
    )

    expect(resultado).toEqual({ ok: false, error: 'PRECISION_INVALIDA' })
  })

  it('rechaza apalancamiento con más de cuatro decimales', () => {
    const resultado = proyectarEscenarioCfd(
      crearEntrada({ apalancamiento: 1.00001 }),
    )

    expect(resultado).toEqual({ ok: false, error: 'PRECISION_INVALIDA' })
  })

  it('no muta los datos de entrada', () => {
    const entrada = crearEntrada()
    const copia = structuredClone(entrada)

    proyectarEscenarioCfd(entrada)

    expect(entrada).toEqual(copia)
  })

  it('mantiene los motores Spot y de futuros existentes sin cambio de fórmulas', () => {
    const apertura = abrirPosicion(
      {
        id: 'posicion-regresion',
        simbolo: 'BTCUSDT',
        lado: 'long',
        precio: 100,
        margin: 100,
        leverage: 10,
        tipoOrden: 'taker',
        saldoDisponible: 200,
        timestamp: 1,
      },
      CONFIG_POR_DEFECTO,
    )
    const compra = comprarActivo(
      { saldo: 100, activos: [] },
      'BTCUSDT',
      50,
      100,
      1,
    )

    expect(apertura.ok).toBe(true)
    if (apertura.ok) {
      expect(apertura.valor.posicion.quantity).toBe(10)
      expect(calcularPnL(apertura.valor.posicion, 110)).toBeCloseTo(100, 12)
    }

    expect(compra.ok).toBe(true)
    if (compra.ok) {
      expect(valorCartera(compra.valor.cartera, { BTCUSDT: 110 })).toMatchObject({
        ok: true,
        valor: { valorTotal: 104.975 },
      })
    }
  })
})

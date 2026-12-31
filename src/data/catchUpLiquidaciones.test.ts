import { describe, expect, it, vi } from 'vitest'
import {
  ejecutarCatchUpLiquidaciones,
  obtenerVelasMarkHistoricas,
} from './catchUpLiquidaciones'
import type { MarkPriceVela } from './binance'
import type { SimboloActivo } from './activos'
import { CONFIG_POR_DEFECTO, precioLiquidacion } from '../engine'
import type { Posicion } from '../engine'
import { crearEstadoCarteraInicial } from './carteraUnificada'
import type { EstadoCartera } from './carteraUnificada'

function crearPosicion(
  sobreescritos: Partial<{
    id: string
    simbolo: SimboloActivo
    lado: 'long' | 'short'
    entryPrice: number
    margin: number
    leverage: number
    quantity: number
    openFee: number
    tipoOrden: 'maker' | 'taker'
    timestamp: number
  }> = {},
): Posicion {
  return {
    id: sobreescritos.id ?? 'pos-test',
    simbolo: sobreescritos.simbolo ?? 'BTCUSDT',
    lado: sobreescritos.lado ?? 'long',
    entryPrice: sobreescritos.entryPrice ?? 50_000,
    margin: sobreescritos.margin ?? 1000,
    leverage: sobreescritos.leverage ?? 10,
    quantity: sobreescritos.quantity ?? 10,
    openFee: sobreescritos.openFee ?? 25,
    tipoOrden: sobreescritos.tipoOrden ?? 'taker',
    timestamp: sobreescritos.timestamp ?? 1_000_000_000_000,
  }
}

function estadoConPosiciones(
  posiciones: Posicion[],
): EstadoCartera {
  return {
    ...crearEstadoCarteraInicial(),
    cartera: {
      ...crearEstadoCarteraInicial().cartera,
      saldo: 5000,
    },
    posiciones,
  }
}

function vela(
  openTime: number,
  closeTime: number,
  high: number,
  low: number,
): MarkPriceVela {
  return { openTime, closeTime, high, low }
}

/**
 * Crea un mockeo de fetch que devuelve filas de Binance REST (array de arrays)
 * solo en la primera llamada, y [] en las subsiguientes (para evitar bucles
 * de paginación en los tests).
 */
function mockFetchPrimeraLlamada(
  filasPrimeraLlamada: unknown[][],
): ReturnType<typeof vi.fn> {
  let llamada = 0
  const fetchMock = vi.fn(async (_url: string) => {
    llamada += 1
    if (llamada === 1) {
      return { ok: true, json: async () => filasPrimeraLlamada }
    }
    return { ok: true, json: async () => [] }
  })
  return fetchMock
}

describe('obtenerVelasMarkHistoricas', () => {
  it('construye la URL con símbolo, intervalo y límites de tiempo', async () => {
    let urlCapturada: string | null = null
    const fetchMock = vi.fn(async (url: string) => {
      urlCapturada = url
      return { ok: true, json: async () => [] }
    })
    vi.stubGlobal('fetch', fetchMock as any)

    await obtenerVelasMarkHistoricas('BTCUSDT', 1_000_000_000_000, 1_000_000_060_000)

    expect(urlCapturada).toContain('fapi/v1/markPriceKlines')
    expect(urlCapturada).toContain('symbol=BTCUSDT')
    expect(urlCapturada).toContain('interval=1m')
    expect(urlCapturada).toContain('startTime=1000000000000')
    expect(urlCapturada).toContain('endTime=1000000060000')
    expect(urlCapturada).toContain('limit=1500')

    vi.unstubAllGlobals()
  })

  it('no entra en bucle infinito: respeta MAX_ITERACIONES_PAGINACION', async () => {
    const filaVela = [
      1_000_000_000_000,
      '50000',
      '50100',
      '49900',
      '50000',
      '10',
      1_000_000_060_000,
    ]
    const fetchMock = mockFetchPrimeraLlamada([filaVela])
    vi.stubGlobal('fetch', fetchMock as any)

    const resultado = await obtenerVelasMarkHistoricas(
      'BTCUSDT',
      1_000_000_000_000,
      1_000_000_120_000,
    )

    expect(resultado.length).toBe(1)
    expect(fetchMock).toHaveBeenCalledTimes(2) // 1ª con datos, 2ª con []

    vi.unstubAllGlobals()
  })

  it('lanza error cuando la respuesta HTTP no es ok', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 500,
    }))
    vi.stubGlobal('fetch', fetchMock as any)

    await expect(
      obtenerVelasMarkHistoricas('BTCUSDT', 1_000_000_000_000, 1_000_000_060_000),
    ).rejects.toThrow(/Error 500/)

    vi.unstubAllGlobals()
  })
})

describe('detección de cruce', () => {
  it('Long cruza cuando el low de la vela alcanza el precio de liquidación', () => {
    const posicion = crearPosicion({ lado: 'long', entryPrice: 50_000 })
    const precioLiq = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)

    const velaCruza = vela(
      1_000_000_000_000,
      1_000_000_060_000,
      50_100,
      precioLiq,
    )

    const evaluacion = evaluarPosicionContraVela(posicion, velaCruza)
    expect(evaluacion?.liquida).toBe(true)
    expect(evaluacion?.precioMark).toBe(precioLiq)
  })

  it('Short cruza cuando el high de la vela alcanza el precio de liquidación', () => {
    const posicion = crearPosicion({ lado: 'short', entryPrice: 50_000 })
    const precioLiq = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)

    const velaCruza = vela(
      1_000_000_000_000,
      1_000_000_060_000,
      precioLiq,
      49_900,
    )

    const evaluacion = evaluarPosicionContraVela(posicion, velaCruza)
    expect(evaluacion?.liquida).toBe(true)
    expect(evaluacion?.precioMark).toBe(precioLiq)
  })

  it('no cruza cuando el extremo no alcanza el umbral', () => {
    const posicion = crearPosicion({ lado: 'long', entryPrice: 50_000 })
    const precioLiq = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)

    const velaSinCruce = vela(
      1_000_000_000_000,
      1_000_000_060_000,
      50_100,
      precioLiq + 1,
    )

    const evaluacion = evaluarPosicionContraVela(posicion, velaSinCruce)
    expect(evaluacion).toBeNull()
  })
})

describe('orden temporal y una sola liquidación', () => {
  it('solo evalúa cada posición desde la vela de su apertura', async () => {
    const aperturaAntigua = 1_000_000_000_000
    const aperturaNueva = aperturaAntigua + 120_000
    const antigua = crearPosicion({
      id: 'pos-antigua',
      timestamp: aperturaAntigua,
    })
    const nueva = crearPosicion({
      id: 'pos-nueva',
      timestamp: aperturaNueva,
    })
    const precioLiq = precioLiquidacion(antigua, CONFIG_POR_DEFECTO)
    const velas = [
      vela(aperturaAntigua, aperturaAntigua + 60_000, precioLiq, precioLiq),
      vela(aperturaNueva, aperturaNueva + 60_000, 50_100, precioLiq + 1),
    ]

    const resultado = await ejecutarCatchUpLiquidaciones(
      estadoConPosiciones([antigua, nueva]),
      {
        obtenerVelasMark: async () => velas,
        ahora: aperturaNueva + 120_000,
        persistir: false,
      },
    )

    expect(resultado.liquidadas.map((op) => op.posicion.id)).toEqual([
      'pos-antigua',
    ])
    expect(resultado.estado.posiciones.map((posicion) => posicion.id)).toEqual([
      'pos-nueva',
    ])
  })

  it('procesa la primera vela que cruza y registra una sola liquidación', async () => {
    const posicion = crearPosicion({
      timestamp: 1_000_000_000_000,
      lado: 'long',
    })

    const precioLiq = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)

    const filasBinance = [
      [
        1_000_000_000_000,
        '50000',
        '50100',
        (precioLiq + 10).toString(),
        '50000',
        '10',
        1_000_000_060_000,
      ],
      [
        1_000_000_060_000,
        '50000',
        '50200',
        precioLiq.toString(),
        '50000',
        '10',
        1_000_000_120_000,
      ],
      [
        1_000_000_120_000,
        '50000',
        '50300',
        (precioLiq - 100).toString(),
        '50000',
        '10',
        1_000_000_180_000,
      ],
    ]

    const fetchMock = mockFetchPrimeraLlamada(filasBinance)
    vi.stubGlobal('fetch', fetchMock as any)

    const estadoInicial = estadoConPosiciones([posicion])
    const resultado = await ejecutarCatchUpLiquidaciones(estadoInicial, {
      obtenerVelasMark: obtenerVelasMarkHistoricas,
      ahora: 1_000_000_180_000,
      persistir: false,
    })

    vi.unstubAllGlobals()

    expect(resultado.liquidadas).toHaveLength(1)
    expect(resultado.liquidadas[0]?.origen).toBe('automatica')
    expect(resultado.estado.posiciones).toHaveLength(0)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('no repite una liquidación ya existente en el historial', async () => {
    const posicion = crearPosicion({
      timestamp: 1_000_000_000_000,
      lado: 'long',
    })

    const estadoConLiquidacion: EstadoCartera = {
      ...estadoConPosiciones([posicion]),
      operacionesApalancadas: [
        {
          tipo: 'liquidacion',
          timestamp: 1_000_000_060_000,
          posicion,
          precioMark: 40_000,
          precioLiquidacion: 40_000,
          resultado: {
            posicionId: posicion.id,
            timestamp: 1_000_000_060_000,
            montoDevuelto: 0,
            pnlNeto: -1025,
          },
          origen: 'automatica',
        },
      ],
    }

    const precioLiq = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)
    const filasBinance = [
      [
        1_000_000_060_000,
        '50000',
        '50200',
        precioLiq.toString(),
        '50000',
        '10',
        1_000_000_120_000,
      ],
    ]

    const fetchMock = mockFetchPrimeraLlamada(filasBinance)
    vi.stubGlobal('fetch', fetchMock as any)

    const resultado = await ejecutarCatchUpLiquidaciones(estadoConLiquidacion, {
      obtenerVelasMark: obtenerVelasMarkHistoricas,
      ahora: 1_000_000_200_000,
      persistir: false,
    })

    vi.unstubAllGlobals()

    expect(resultado.liquidadas).toHaveLength(0)
    expect(resultado.estado.posiciones).toHaveLength(1)
  })
})

describe('estado de cartera tras liquidación', () => {
  it('elimina la posición liquidada, conserva las no cruzadas y actualiza el historial', async () => {
    const posicionCruza = crearPosicion({
      id: 'pos-cruza',
      simbolo: 'BTCUSDT',
      lado: 'long',
      timestamp: 1_000_000_000_000,
    })
    const posicionNoCruza = crearPosicion({
      id: 'pos-no-cruza',
      simbolo: 'ETHUSDT',
      lado: 'long',
      entryPrice: 2500,
      margin: 500,
      leverage: 10,
      quantity: 10,
      openFee: 12.5,
      timestamp: 1_000_000_000_000,
    })

    const precioLiqCruza = precioLiquidacion(posicionCruza, CONFIG_POR_DEFECTO)

    const filasBinance = [
      [
        1_000_000_060_000,
        '50000',
        '50200',
        precioLiqCruza.toString(),
        '50000',
        '10',
        1_000_000_120_000,
      ],
    ]

    const fetchMock = mockFetchPrimeraLlamada(filasBinance)
    vi.stubGlobal('fetch', fetchMock as any)

    const estadoInicial = estadoConPosiciones([posicionCruza, posicionNoCruza])
    const resultado = await ejecutarCatchUpLiquidaciones(estadoInicial, {
      obtenerVelasMark: obtenerVelasMarkHistoricas,
      ahora: 1_000_000_200_000,
      persistir: false,
    })

    vi.unstubAllGlobals()

    expect(resultado.liquidadas).toHaveLength(1)
    expect(resultado.liquidadas[0]?.posicion.id).toBe('pos-cruza')
    expect(resultado.liquidadas[0]?.origen).toBe('automatica')
    expect(resultado.estado.posiciones).toHaveLength(1)
    expect(resultado.estado.posiciones[0]?.id).toBe('pos-no-cruza')
    expect(resultado.estado.operacionesApalancadas).toHaveLength(1)
    expect(resultado.estado.operacionesApalancadas[0]?.tipo).toBe('liquidacion')
  })
})

describe('reinicio y reintento', () => {
  it('ejecutar dos veces sobre la misma cartera produce un único evento', async () => {
    const posicion = crearPosicion({
      timestamp: 1_000_000_000_000,
      lado: 'long',
    })

    const precioLiq = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)
    const filasBinance = [
      [
        1_000_000_060_000,
        '50000',
        '50200',
        precioLiq.toString(),
        '50000',
        '10',
        1_000_000_120_000,
      ],
    ]

    const fetchMock = mockFetchPrimeraLlamada(filasBinance)
    vi.stubGlobal('fetch', fetchMock as any)

    const estadoInicial = estadoConPosiciones([posicion])

    const resultado1 = await ejecutarCatchUpLiquidaciones(estadoInicial, {
      obtenerVelasMark: obtenerVelasMarkHistoricas,
      ahora: 1_000_000_200_000,
      persistir: false,
    })

    const resultado2 = await ejecutarCatchUpLiquidaciones(resultado1.estado, {
      obtenerVelasMark: obtenerVelasMarkHistoricas,
      ahora: 1_000_000_200_000,
      persistir: false,
    })

    vi.unstubAllGlobals()

    expect(resultado1.liquidadas).toHaveLength(1)
    expect(resultado2.liquidadas).toHaveLength(0)
    expect(resultado2.estado.posiciones).toHaveLength(0)
  })
})

describe('errores de red', () => {
  it('no confirma ni elimina una liquidación si falla su persistencia', async () => {
    const posicion = crearPosicion({
      timestamp: 1_000_000_000_000,
      lado: 'long',
    })
    const precioLiq = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)

    const resultado = await ejecutarCatchUpLiquidaciones(
      estadoConPosiciones([posicion]),
      {
        obtenerVelasMark: async () => [
          vela(
            1_000_000_000_000,
            1_000_000_060_000,
            50_100,
            precioLiq,
          ),
        ],
        ahora: 1_000_000_120_000,
        persistir: true,
        persistirLiquidacion: async () => false,
      },
    )

    expect(resultado.completado).toBe(false)
    expect(resultado.liquidadas).toHaveLength(0)
    expect(resultado.estado.posiciones).toHaveLength(1)
    expect(resultado.estado.posiciones[0]?.id).toBe('pos-test')
  })

  it('persiste mediante el callback remoto sin consultar localStorage', async () => {
    const posicion = crearPosicion({
      timestamp: 1_000_000_000_000,
      lado: 'long',
    })
    const precioLiq = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)
    let liquidacionesPersistidas = 0

    vi.stubGlobal('localStorage', undefined)
    const resultado = await ejecutarCatchUpLiquidaciones(
      estadoConPosiciones([posicion]),
      {
        obtenerVelasMark: async () => [
          vela(
            1_000_000_000_000,
            1_000_000_060_000,
            50_100,
            precioLiq,
          ),
        ],
        ahora: 1_000_000_120_000,
        persistir: true,
        persistirLiquidacion: async () => {
          liquidacionesPersistidas += 1
          return true
        },
      },
    )
    vi.unstubAllGlobals()

    expect(resultado.completado).toBe(true)
    expect(liquidacionesPersistidas).toBe(1)
  })

  it('fallo de HTTP deja el catch-up incompleto y no liquida con historial parcial', async () => {
    const posicion = crearPosicion({
      timestamp: 1_000_000_000_000,
      lado: 'long',
    })

    const fetchMock = vi.fn(async () => {
      throw new Error('timeout')
    })
    vi.stubGlobal('fetch', fetchMock as any)

    const estadoInicial = estadoConPosiciones([posicion])
    const resultado = await ejecutarCatchUpLiquidaciones(estadoInicial, {
      obtenerVelasMark: obtenerVelasMarkHistoricas,
      ahora: 1_000_000_200_000,
      persistir: false,
    })

    vi.unstubAllGlobals()

    expect(resultado.completado).toBe(false)
    expect(resultado.errores.length).toBeGreaterThan(0)
    expect(resultado.estado.posiciones).toHaveLength(1)
  })

  it('JSON incorrecto en un símbolo no rompe el catch-up de otros símbolos', async () => {
    const posicionBtc = crearPosicion({
      id: 'pos-btc',
      simbolo: 'BTCUSDT',
      lado: 'long',
      timestamp: 1_000_000_000_000,
    })
    const posicionEth = crearPosicion({
      id: 'pos-eth',
      simbolo: 'ETHUSDT',
      lado: 'long',
      entryPrice: 2500,
      margin: 500,
      leverage: 10,
      quantity: 10,
      openFee: 12.5,
      timestamp: 1_000_000_000_000,
    })

    const precioLiqEth = precioLiquidacion(posicionEth, CONFIG_POR_DEFECTO)
    const filasEth = [
      [
        1_000_000_060_000,
        '2500',
        '2510',
        precioLiqEth.toString(),
        '2500',
        '1',
        1_000_000_120_000,
      ],
    ]

    let llamada = 0
    const fetchMock = vi.fn(async (_url: string) => {
      llamada += 1
      if (llamada === 1) {
        // BTC falla con JSON inválido
        return { ok: true, json: async () => { throw new Error('no es JSON') } }
      }
      // ETH devuelve velas que cruzan
      return { ok: true, json: async () => filasEth }
    })
    vi.stubGlobal('fetch', fetchMock as any)

    const estadoInicial = estadoConPosiciones([posicionBtc, posicionEth])
    const resultado = await ejecutarCatchUpLiquidaciones(estadoInicial, {
      obtenerVelasMark: obtenerVelasMarkHistoricas,
      ahora: 1_000_000_200_000,
      persistir: false,
    })

    vi.unstubAllGlobals()

    expect(resultado.completado).toBe(false)
    expect(resultado.errores.length).toBeGreaterThan(0)
    expect(resultado.liquidadas.length).toBe(1)
    expect(resultado.liquidadas[0]?.posicion.id).toBe('pos-eth')
    expect(resultado.estado.posiciones).toHaveLength(1)
    expect(resultado.estado.posiciones[0]?.id).toBe('pos-btc')
  })
})

describe('sin posiciones abiertas', () => {
  it('no pide velas y completa inmediatamente', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock as any)

    const estadoInicial = estadoConPosiciones([])
    const resultado = await ejecutarCatchUpLiquidaciones(estadoInicial, {
      obtenerVelasMark: obtenerVelasMarkHistoricas,
      ahora: 1_000_000_200_000,
      persistir: false,
    })

    vi.unstubAllGlobals()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(resultado.completado).toBe(true)
    expect(resultado.liquidadas).toHaveLength(0)
  })
})

// ====================================================================
// Helpers de prueba
// ====================================================================

function evaluarPosicionContraVela(
  posicion: Posicion,
  vela: MarkPriceVela,
) {
  const precioLiq = precioLiquidacion(posicion, CONFIG_POR_DEFECTO)

  if (posicion.lado === 'long' && vela.low <= precioLiq) {
    return { liquida: true, precioMark: vela.low }
  }

  if (posicion.lado === 'short' && vela.high >= precioLiq) {
    return { liquida: true, precioMark: vela.high }
  }

  return null
}

import { describe, expect, it } from 'vitest'
import { comprarActivo, venderActivo } from '../engine'
import {
  CLAVE_ALMACEN_CARTERA,
  guardarCarteraSpot,
} from './almacenCartera'
import {
  CLAVE_ALMACEN_CARTERA_UNIFICADA,
  cargarCarteraUnificada,
  ejecutarMutacionCartera,
  guardarCarteraUnificada,
  leerEstadoVigente,
  liquidarAutomaticamentePersistida,
  normalizarEstadoUnificado,
  reiniciarAlmacenCartera,
  VERSION_CARTERA_UNIFICADA,
} from './almacenCarteraUnificada'
import {
  abrirPosicionEnCartera,
  aplicarCompraSpot,
  cierreParcialEnCartera,
  cerrarPosicionEnCartera,
  crearEstadoCarteraInicial,
  liquidarAutomaticamente,
} from './carteraUnificada'
import type { EstadoCartera } from './carteraUnificada'
import {
  aplicarResultadoCompra,
  aplicarResultadoVenta,
  crearEstadoInicial,
} from './carteraSpot'
import type { EstadoCarteraSpot } from './carteraSpot'
import type { PrecioEnVivo } from './tipos'

type OpcionesAlmacen = {
  fallarSetItem?: (clave: string, valor: string) => boolean
  fallarGetItem?: () => boolean
  fallarRemoveItem?: (clave: string) => boolean
}

function crearAlmacen(
  datosIniciales: Record<string, string> = {},
  opciones: OpcionesAlmacen = {},
) {
  const datos = new Map<string, string>(Object.entries(datosIniciales))
  const llamadas = {
    setItem: [] as string[],
    removeItem: [] as string[],
    orden: [] as string[],
  }

  const almacen: Storage = {
    get length() {
      return datos.size
    },
    clear() {
      datos.clear()
    },
    getItem(clave) {
      if (opciones.fallarGetItem?.()) {
        throw new Error('almacenamiento bloqueado')
      }

      return datos.get(clave) ?? null
    },
    key(indice) {
      return [...datos.keys()][indice] ?? null
    },
    removeItem(clave) {
      llamadas.removeItem.push(clave)
      llamadas.orden.push(`remove:${clave}`)

      if (opciones.fallarRemoveItem?.(clave)) {
        throw new Error('no se pudo borrar')
      }

      datos.delete(clave)
    },
    setItem(clave, valor) {
      llamadas.setItem.push(clave)
      llamadas.orden.push(`set:${clave}`)

      if (opciones.fallarSetItem?.(clave, valor)) {
        throw new Error('cuota superada')
      }

      datos.set(clave, valor)
    },
  }

  return { almacen, datos, llamadas }
}

function conSaldoPrueba(estado: EstadoCartera): EstadoCartera {
  return { ...estado, cartera: { ...estado.cartera, saldo: 10_000 } }
}

function desenvolver<T>(resultado: {
  ok: boolean
  valor?: T
  error?: string
}): T {
  if (!resultado.ok) {
    throw new Error(`Error inesperado: ${resultado.error}`)
  }

  return resultado.valor as T
}

function estadoConTodo(): EstadoCartera {
  const creada = crearEstadoCarteraInicial()
  let estado = { ...creada, cartera: { ...creada.cartera, saldo: 10_000 } }

  const compra = comprarActivo(estado.cartera, 'BTCUSDT', 1000, 50_000, 100)
  estado = aplicarCompraSpot(estado, desenvolver(compra))

  estado = desenvolver(
    abrirPosicionEnCartera(estado, {
      id: 'pos-long',
      lado: 'long',
      margin: 1000,
      leverage: 10,
      precio: 50_000,
      timestamp: 200,
    }),
  ).estado

  estado = desenvolver(
    cierreParcialEnCartera(estado, 'pos-long', 0.5, 55_000, 300),
  ).estado

  estado = desenvolver(
    abrirPosicionEnCartera(estado, {
      id: 'pos-short',
      lado: 'short',
      margin: 500,
      leverage: 5,
      precio: 50_000,
      timestamp: 400,
    }),
  ).estado

  estado = liquidarAutomaticamente(estado, 'BTCUSDT', 60_000, 500).estado

  estado = desenvolver(
    abrirPosicionEnCartera(estado, {
      id: 'pos-cerrada',
      lado: 'long',
      margin: 200,
      leverage: 2,
      precio: 50_000,
      timestamp: 600,
    }),
  ).estado

  estado = desenvolver(
    cerrarPosicionEnCartera(estado, 'pos-cerrada', 51_000, 700),
  ).estado

  return estado
}

function estadoSpotAntiguo(): EstadoCarteraSpot {
  const creada = crearEstadoInicial()
  const inicial = { ...creada, cartera: { ...creada.cartera, saldo: 10_000 } }
  const compra = desenvolver(
    comprarActivo(inicial.cartera, 'BTCUSDT', 1000, 50_000, 100),
  )
  const trasCompra = aplicarResultadoCompra(inicial, compra)
  const venta = desenvolver(
    venderActivo(trasCompra.cartera, 'BTCUSDT', 0.01, 60_000, 200),
  )

  return aplicarResultadoVenta(trasCompra, venta)
}

function payloadValido(): Record<string, unknown> {
  const estado = estadoConTodo()

  return {
    version: VERSION_CARTERA_UNIFICADA,
    cartera: estado.cartera,
    posiciones: estado.posiciones,
    operaciones: estado.operaciones,
    operacionesApalancadas: estado.operacionesApalancadas,
  }
}

describe('guardar y cargar la cartera unificada', () => {
  it('empieza con 200 USDT si el almacenamiento está vacío o no existe', () => {
    const { almacen } = crearAlmacen()

    expect(cargarCarteraUnificada(almacen)).toEqual(
      crearEstadoCarteraInicial(),
    )
    expect(cargarCarteraUnificada(null)).toEqual(
      crearEstadoCarteraInicial(),
    )
  })

  it('guarda y recupera Spot, posiciones e historial apalancado', () => {
    const { almacen, datos } = crearAlmacen()
    const estado = estadoConTodo()

    expect(guardarCarteraUnificada(estado, almacen)).toBe(true)
    expect(datos.has(CLAVE_ALMACEN_CARTERA_UNIFICADA)).toBe(true)

    const recuperado = cargarCarteraUnificada(almacen)

    expect(recuperado).toEqual(estado)
    expect(recuperado.posiciones).toHaveLength(1)
    expect(recuperado.posiciones[0].id).toBe('pos-long')
    expect(recuperado.operaciones).toHaveLength(1)
    expect(recuperado.operacionesApalancadas.map((op) => op.tipo)).toEqual([
      'apertura',
      'cierre-parcial',
      'apertura',
      'liquidacion',
      'apertura',
      'cierre',
    ])
    expect(recuperado.operacionesApalancadas[3]).toMatchObject({
      tipo: 'liquidacion',
      origen: 'automatica',
    })
  })

  it('carga sin pérdida los activos y posiciones guardados con símbolos retirados', () => {
    const inicial = crearEstadoCarteraInicial()
    let estado = {
      ...inicial,
      cartera: { ...inicial.cartera, saldo: 500 },
    }
    const compra = comprarActivo(estado.cartera, 'MATICUSDT', 100, 1, 100)
    estado = aplicarCompraSpot(estado, desenvolver(compra))
    estado = desenvolver(
      abrirPosicionEnCartera(estado, {
        id: 'legacy-position',
        simbolo: 'DOTCOM',
        lado: 'long',
        margin: 100,
        leverage: 2,
        precio: 100,
        timestamp: 200,
      }),
    ).estado
    const { almacen } = crearAlmacen()

    expect(guardarCarteraUnificada(estado, almacen)).toBe(true)

    const recuperado = cargarCarteraUnificada(almacen)

    expect(recuperado.cartera.activos[0].simbolo).toBe('MATICUSDT')
    expect(recuperado.operaciones[0].simbolo).toBe('MATICUSDT')
    expect(recuperado.posiciones[0].simbolo).toBe('DOTCOM')
    expect(recuperado.operacionesApalancadas[0]).toMatchObject({
      tipo: 'apertura',
      posicion: { simbolo: 'DOTCOM' },
    })
  })

  it('no comparte referencias entre el estado guardado y el recuperado', () => {
    const { almacen } = crearAlmacen()
    const estado = estadoConTodo()
    guardarCarteraUnificada(estado, almacen)

    const recuperado = cargarCarteraUnificada(almacen)
    recuperado.cartera.saldo = 0
    recuperado.cartera.activos[0].cantidad = 0
    recuperado.posiciones[0].margin = 0
    recuperado.operacionesApalancadas.length = 0

    expect(cargarCarteraUnificada(almacen)).toEqual(estado)
  })

  it('devuelve false sin lanzar si no se puede guardar', () => {
    const estado = crearEstadoCarteraInicial()
    const { almacen } = crearAlmacen(
      {},
      { fallarSetItem: () => true },
    )

    expect(guardarCarteraUnificada(estado, null)).toBe(false)
    expect(guardarCarteraUnificada(estado, almacen)).toBe(false)
  })

  it('vuelve al estado inicial si leer lanza un error', () => {
    const { almacen } = crearAlmacen({}, { fallarGetItem: () => true })

    expect(cargarCarteraUnificada(almacen)).toEqual(
      crearEstadoCarteraInicial(),
    )
  })

  it.each([
    ['JSON dañado', '{esto no es json'],
    ['texto vacío', ''],
    ['null', 'null'],
    [
      'versión antigua en la clave nueva',
      JSON.stringify({ ...payloadValido(), version: 1 }),
    ],
    [
      'saldo negativo',
      JSON.stringify({
        ...payloadValido(),
        cartera: { saldo: -1, activos: [] },
      }),
    ],
    [
      'posiciones duplicadas',
      JSON.stringify({
        ...payloadValido(),
        posiciones: [
          (payloadValido().posiciones as unknown[])[0],
          (payloadValido().posiciones as unknown[])[0],
        ],
      }),
    ],
    [
      'posición con apalancamiento excesivo',
      JSON.stringify({
        ...payloadValido(),
        posiciones: [
          {
            ...(payloadValido().posiciones as Record<string, unknown>[])[0],
            leverage: 101,
          },
        ],
      }),
    ],
    [
      'posición con cantidad cero',
      JSON.stringify({
        ...payloadValido(),
        posiciones: [
          {
            ...(payloadValido().posiciones as Record<string, unknown>[])[0],
            quantity: 0,
          },
        ],
      }),
    ],
    [
      'posición con lado desconocido',
      JSON.stringify({
        ...payloadValido(),
        posiciones: [
          {
            ...(payloadValido().posiciones as Record<string, unknown>[])[0],
            lado: 'otro',
          },
        ],
      }),
    ],
    [
      'historial spot que no es lista',
      JSON.stringify({ ...payloadValido(), operaciones: {} }),
    ],
    [
      'historial apalancado que no es lista',
      JSON.stringify({
        ...payloadValido(),
        operacionesApalancadas: {},
      }),
    ],
    [
      'operación apalancada desconocida',
      JSON.stringify({
        ...payloadValido(),
        operacionesApalancadas: [{ tipo: 'transferencia', timestamp: 1 }],
      }),
    ],
    [
      'liquidación con origen desconocido',
      JSON.stringify({
        ...payloadValido(),
        operacionesApalancadas: [
          {
            ...(payloadValido()
              .operacionesApalancadas as Record<string, unknown>[])[3],
            origen: 'manual',
          },
        ],
      }),
    ],
    [
      'liquidación con posición que no coincide',
      JSON.stringify({
        ...payloadValido(),
        operacionesApalancadas: [
          {
            ...(payloadValido()
              .operacionesApalancadas as Record<string, unknown>[])[3],
            resultado: {
              ...((payloadValido()
                .operacionesApalancadas as Record<string, unknown>[])[3]
                .resultado as Record<string, unknown>),
              posicionId: 'otra',
            },
          },
        ],
      }),
    ],
    [
      'cierre parcial con fracción 1',
      JSON.stringify({
        ...payloadValido(),
        operacionesApalancadas: [
          {
            ...(payloadValido()
              .operacionesApalancadas as Record<string, unknown>[])[1],
            fraccion: 1,
          },
        ],
      }),
    ],
    [
      'cierre con resultado no numérico',
      JSON.stringify({
        ...payloadValido(),
        operacionesApalancadas: [
          {
            ...(payloadValido()
              .operacionesApalancadas as Record<string, unknown>[])[5],
            resultado: {
              ...((payloadValido()
                .operacionesApalancadas as Record<string, unknown>[])[5]
                .resultado as Record<string, unknown>),
              pnlNeto: 'mucho',
            },
          },
        ],
      }),
    ],
  ])('vuelve a la cartera inicial con datos dañados: %s', (_caso, crudo) => {
    const { almacen } = crearAlmacen({
      [CLAVE_ALMACEN_CARTERA_UNIFICADA]: crudo,
    })

    expect(cargarCarteraUnificada(almacen)).toEqual(
      crearEstadoCarteraInicial(),
    )
  })
})

describe('migración desde la cartera Spot v1', () => {
  it('traspasa saldo, activos e historial y borra la clave antigua solo tras guardar la nueva', () => {
    const antiguo = estadoSpotAntiguo()
    const { almacen: almacenAntiguo } = crearAlmacen()
    expect(guardarCarteraSpot(antiguo, almacenAntiguo)).toBe(true)
    const crudoAntiguo = almacenAntiguo.getItem(CLAVE_ALMACEN_CARTERA)
    expect(crudoAntiguo).not.toBeNull()

    const { almacen, datos, llamadas } = crearAlmacen({
      [CLAVE_ALMACEN_CARTERA]: crudoAntiguo as string,
    })

    const migrado = cargarCarteraUnificada(almacen)

    expect(migrado.cartera).toEqual(antiguo.cartera)
    expect(migrado.operaciones).toEqual(antiguo.operaciones)
    expect(migrado.posiciones).toEqual([])
    expect(migrado.operacionesApalancadas).toEqual([])
    expect(datos.has(CLAVE_ALMACEN_CARTERA_UNIFICADA)).toBe(true)
    expect(datos.has(CLAVE_ALMACEN_CARTERA)).toBe(false)
    expect(llamadas.orden[0]).toBe(`set:${CLAVE_ALMACEN_CARTERA_UNIFICADA}`)
    expect(llamadas.orden[1]).toBe(`remove:${CLAVE_ALMACEN_CARTERA}`)
    expect(cargarCarteraUnificada(almacen)).toEqual(migrado)
  })

  it('conserva los datos antiguos si falla el guardado del formato nuevo', () => {
    const antiguo = estadoSpotAntiguo()
    const { almacen: almacenAntiguo } = crearAlmacen()
    guardarCarteraSpot(antiguo, almacenAntiguo)
    const crudoAntiguo = almacenAntiguo.getItem(
      CLAVE_ALMACEN_CARTERA,
    ) as string

    const { almacen, datos, llamadas } = crearAlmacen(
      { [CLAVE_ALMACEN_CARTERA]: crudoAntiguo },
      {
        fallarSetItem: (clave) =>
          clave === CLAVE_ALMACEN_CARTERA_UNIFICADA,
      },
    )

    const migrado = cargarCarteraUnificada(almacen)

    expect(migrado.cartera).toEqual(antiguo.cartera)
    expect(migrado.operaciones).toEqual(antiguo.operaciones)
    expect(datos.get(CLAVE_ALMACEN_CARTERA)).toBe(crudoAntiguo)
    expect(datos.has(CLAVE_ALMACEN_CARTERA_UNIFICADA)).toBe(false)
    expect(llamadas.removeItem).toEqual([])
  })

  it('no borra datos antiguos dañados ni los usa', () => {
    const { almacen, datos, llamadas } = crearAlmacen({
      [CLAVE_ALMACEN_CARTERA]: '{dañado',
    })

    expect(cargarCarteraUnificada(almacen)).toEqual(
      crearEstadoCarteraInicial(),
    )
    expect(datos.get(CLAVE_ALMACEN_CARTERA)).toBe('{dañado')
    expect(llamadas.removeItem).toEqual([])
  })

  it('prioriza el formato nuevo si ya existe y es válido', () => {
    const nuevo = estadoConTodo()
    const antiguo = estadoSpotAntiguo()
    const { almacen: almacenAntiguo } = crearAlmacen()
    guardarCarteraSpot(antiguo, almacenAntiguo)
    const crudoAntiguo = almacenAntiguo.getItem(
      CLAVE_ALMACEN_CARTERA,
    ) as string

    const { almacen, datos } = crearAlmacen({
      [CLAVE_ALMACEN_CARTERA]: crudoAntiguo,
    })
    guardarCarteraUnificada(nuevo, almacen)

    expect(cargarCarteraUnificada(almacen)).toEqual(nuevo)
    expect(datos.has(CLAVE_ALMACEN_CARTERA)).toBe(true)
  })

  it('recupera los datos antiguos si la clave nueva está dañada', () => {
    const antiguo = estadoSpotAntiguo()
    const { almacen: almacenAntiguo } = crearAlmacen()
    guardarCarteraSpot(antiguo, almacenAntiguo)
    const crudoAntiguo = almacenAntiguo.getItem(
      CLAVE_ALMACEN_CARTERA,
    ) as string

    const { almacen, datos } = crearAlmacen({
      [CLAVE_ALMACEN_CARTERA]: crudoAntiguo,
      [CLAVE_ALMACEN_CARTERA_UNIFICADA]: '{roto',
    })

    const recuperado = cargarCarteraUnificada(almacen)

    expect(recuperado.cartera).toEqual(antiguo.cartera)
    expect(recuperado.operaciones).toEqual(antiguo.operaciones)
    expect(datos.has(CLAVE_ALMACEN_CARTERA)).toBe(false)
    expect(
      normalizarEstadoUnificado(
        JSON.parse(
          datos.get(CLAVE_ALMACEN_CARTERA_UNIFICADA) as string,
        ),
      ),
    ).toEqual(recuperado)
  })
})

describe('reinicio completo de la cartera', () => {
  it('guarda el estado inicial y después borra solo la cartera antigua', () => {
    const nuevo = estadoConTodo()
    const antiguo = estadoSpotAntiguo()
    const { almacen, datos, llamadas } = crearAlmacen()
    guardarCarteraUnificada(nuevo, almacen)
    guardarCarteraSpot(antiguo, almacen)
    llamadas.orden.length = 0
    llamadas.setItem.length = 0
    llamadas.removeItem.length = 0

    expect(reiniciarAlmacenCartera(almacen)).toBe(true)

    expect(llamadas.setItem).toEqual([CLAVE_ALMACEN_CARTERA_UNIFICADA])
    expect(llamadas.orden).toEqual([
      `set:${CLAVE_ALMACEN_CARTERA_UNIFICADA}`,
      `remove:${CLAVE_ALMACEN_CARTERA}`,
    ])
    expect(datos.has(CLAVE_ALMACEN_CARTERA)).toBe(false)
    expect(datos.has(CLAVE_ALMACEN_CARTERA_UNIFICADA)).toBe(true)
    expect(cargarCarteraUnificada(almacen)).toEqual(
      crearEstadoCarteraInicial(),
    )
  })

  it('no borra nada si falla el guardado del estado inicial', () => {
    const nuevo = estadoConTodo()
    const antiguo = estadoSpotAntiguo()
    const { almacen, datos, llamadas } = crearAlmacen()
    guardarCarteraUnificada(nuevo, almacen)
    guardarCarteraSpot(antiguo, almacen)
    const crudoNuevo = datos.get(CLAVE_ALMACEN_CARTERA_UNIFICADA)
    const crudoAntiguo = datos.get(CLAVE_ALMACEN_CARTERA)
    llamadas.removeItem.length = 0

    const almacenRoto = crearAlmacen(
      {
        [CLAVE_ALMACEN_CARTERA_UNIFICADA]: crudoNuevo as string,
        [CLAVE_ALMACEN_CARTERA]: crudoAntiguo as string,
      },
      { fallarSetItem: () => true },
    )

    expect(reiniciarAlmacenCartera(almacenRoto.almacen)).toBe(false)
    expect(almacenRoto.llamadas.removeItem).toEqual([])
    expect(
      almacenRoto.datos.get(CLAVE_ALMACEN_CARTERA_UNIFICADA),
    ).toBe(crudoNuevo)
    expect(almacenRoto.datos.get(CLAVE_ALMACEN_CARTERA)).toBe(
      crudoAntiguo,
    )
  })

  it('mantiene el reinicio aunque no se pueda borrar la clave antigua', () => {
    const antiguo = estadoSpotAntiguo()
    const { almacen, datos } = crearAlmacen(
      {},
      {
        fallarRemoveItem: (clave) => clave === CLAVE_ALMACEN_CARTERA,
      },
    )
    guardarCarteraUnificada(estadoConTodo(), almacen)
    guardarCarteraSpot(antiguo, almacen)

    expect(reiniciarAlmacenCartera(almacen)).toBe(true)
    expect(datos.has(CLAVE_ALMACEN_CARTERA)).toBe(true)
    expect(cargarCarteraUnificada(almacen)).toEqual(
      crearEstadoCarteraInicial(),
    )
  })

  it('devuelve false sin almacenamiento disponible', () => {
    expect(reiniciarAlmacenCartera(null)).toBe(false)
  })
})

describe('sincronización entre pestañas', () => {
  function mutarCompra(
    monto: number,
    precio: number,
    timestamp: number,
  ) {
    return (vigente: EstadoCartera) => {
      const compra = comprarActivo(
        vigente.cartera,
        'BTCUSDT',
        monto,
        precio,
        timestamp,
      )

      if (!compra.ok) {
        return compra
      }

      return {
        ok: true as const,
        estado: aplicarCompraSpot(vigente, compra.valor),
        valor: compra.valor,
      }
    }
  }

  function mutarApertura(
    id: string,
    margin: number,
    leverage: number,
    timestamp: number,
  ) {
    return (vigente: EstadoCartera) => {
      const apertura = abrirPosicionEnCartera(vigente, {
        id,
        lado: 'long',
        margin,
        leverage,
        precio: 50_000,
        timestamp,
      })

      if (!apertura.ok) {
        return apertura
      }

      return {
        ok: true as const,
        estado: apertura.valor.estado,
        valor: apertura.valor,
      }
    }
  }

  it('una pestaña no pisa las operaciones guardadas por la otra', () => {
    const { almacen } = crearAlmacen()
    guardarCarteraUnificada(conSaldoPrueba(crearEstadoCarteraInicial()), almacen)
    const tabA = conSaldoPrueba(cargarCarteraUnificada(almacen))
    const tabB = conSaldoPrueba(cargarCarteraUnificada(almacen))

    const resultadoA = ejecutarMutacionCartera(
      tabA,
      mutarCompra(1000, 50_000, 100),
      almacen,
    )
    const resultadoB = ejecutarMutacionCartera(
      tabB,
      mutarCompra(500, 50_000, 200),
      almacen,
    )

    expect(resultadoA.ok).toBe(true)
    expect(resultadoB.ok).toBe(true)

    const final = cargarCarteraUnificada(almacen)
    expect(final.operaciones).toHaveLength(2)
    expect(final.operaciones.map((op) => op.timestamp)).toEqual([100, 200])
    expect(final.cartera.saldo).toBeCloseTo(10_000 - 1000.5 - 500.25, 8)
    expect(final.cartera.activos[0].cantidad).toBeCloseTo(
      0.02 + 0.01,
      12,
    )
  })

  it('comparte el saldo actualizado entre pestañas y rechaza si ya no alcanza', () => {
    const { almacen } = crearAlmacen()
    guardarCarteraUnificada(conSaldoPrueba(crearEstadoCarteraInicial()), almacen)
    const tabA = conSaldoPrueba(cargarCarteraUnificada(almacen))
    const tabB = conSaldoPrueba(cargarCarteraUnificada(almacen))
    const tabC = conSaldoPrueba(cargarCarteraUnificada(almacen))

    const apertura = ejecutarMutacionCartera(
      tabA,
      mutarApertura('pos-1', 1000, 10, 100),
      almacen,
    )
    expect(apertura.ok).toBe(true)

    const compraB = ejecutarMutacionCartera(
      tabB,
      mutarCompra(1000, 50_000, 200),
      almacen,
    )
    expect(compraB.ok).toBe(true)

    const trasB = cargarCarteraUnificada(almacen)
    expect(trasB.posiciones).toHaveLength(1)
    expect(trasB.operaciones).toHaveLength(1)
    expect(trasB.operacionesApalancadas).toHaveLength(1)
    expect(trasB.cartera.saldo).toBeCloseTo(10_000 - 1005 - 1000.5, 8)

    const compraC = ejecutarMutacionCartera(
      tabC,
      mutarCompra(9000, 50_000, 300),
      almacen,
    )
    expect(compraC).toEqual({ ok: false, error: 'SALDO_INSUFICIENTE' })

    const final = cargarCarteraUnificada(almacen)
    expect(final).toEqual(trasB)
  })

  it('no duplica una liquidación aunque dos pestañas reciban el mismo mark price', () => {
    const estadoInicial = desenvolver(
      abrirPosicionEnCartera(conSaldoPrueba(crearEstadoCarteraInicial()), {
        id: 'pos-long',
        lado: 'long',
        margin: 1000,
        leverage: 10,
        precio: 50_000,
        timestamp: 100,
      }),
    ).estado
    const { almacen } = crearAlmacen()
    guardarCarteraUnificada(estadoInicial, almacen)
    const tabA = conSaldoPrueba(cargarCarteraUnificada(almacen))
    const tabB = cargarCarteraUnificada(almacen)
    const mark: PrecioEnVivo = {
      precio: 45_000,
      actualizadoEn: 1000,
      estado: 'conectado',
      intentosReconexion: 0,
    }

    const resultadoA = liquidarAutomaticamentePersistida(
      tabA,
      'BTCUSDT',
      mark,
      2000,
      almacen,
    )
    const resultadoB = liquidarAutomaticamentePersistida(
      tabB,
      'BTCUSDT',
      mark,
      2001,
      almacen,
    )

    expect(resultadoA.liquidadas).toHaveLength(1)
    expect(resultadoB.liquidadas).toEqual([])

    const final = cargarCarteraUnificada(almacen)
    expect(final.posiciones).toEqual([])
    expect(final.operacionesApalancadas).toHaveLength(2)
    expect(
      final.operacionesApalancadas.filter(
        (operacion) => operacion.tipo === 'liquidacion',
      ),
    ).toHaveLength(1)
    expect(final.cartera.saldo).toBeCloseTo(
      estadoInicial.cartera.saldo,
      10,
    )
  })

  it('no duplica una operación si dos pestañas intentan cerrar la misma posición', () => {
    const estadoInicial = desenvolver(
      abrirPosicionEnCartera(conSaldoPrueba(crearEstadoCarteraInicial()), {
        id: 'pos-1',
        lado: 'long',
        margin: 1000,
        leverage: 10,
        precio: 50_000,
        timestamp: 100,
      }),
    ).estado
    const { almacen } = crearAlmacen()
    guardarCarteraUnificada(estadoInicial, almacen)
    const tabA = cargarCarteraUnificada(almacen)
    const tabB = cargarCarteraUnificada(almacen)

    const cerrar = (vigente: EstadoCartera) => {
      const resultado = cerrarPosicionEnCartera(
        vigente,
        'pos-1',
        55_000,
        200,
      )

      if (!resultado.ok) {
        return resultado
      }

      return {
        ok: true as const,
        estado: resultado.valor.estado,
        valor: resultado.valor.evento,
      }
    }

    const resultadoA = ejecutarMutacionCartera(tabA, cerrar, almacen)
    const resultadoB = ejecutarMutacionCartera(tabB, cerrar, almacen)

    expect(resultadoA.ok).toBe(true)
    expect(resultadoB).toEqual({
      ok: false,
      error: 'POSICION_NO_ENCONTRADA',
    })

    const final = cargarCarteraUnificada(almacen)
    expect(final.posiciones).toEqual([])
    expect(
      final.operacionesApalancadas.filter((op) => op.tipo === 'cierre'),
    ).toHaveLength(1)
  })

  it('lee el estado más reciente si el almacenamiento está disponible', () => {
    const { almacen } = crearAlmacen()
    const inicial = conSaldoPrueba(crearEstadoCarteraInicial())
    guardarCarteraUnificada(inicial, almacen)
    const tabA = conSaldoPrueba(cargarCarteraUnificada(almacen))
    const compra = desenvolver(
      comprarActivo(tabA.cartera, 'BTCUSDT', 1000, 50_000, 100),
    )
    const conCompra = aplicarCompraSpot(tabA, compra)
    guardarCarteraUnificada(conCompra, almacen)

    expect(leerEstadoVigente(almacen, inicial)).toEqual(conCompra)
    expect(leerEstadoVigente(null, inicial)).toBe(inicial)

    const { almacen: almacenRoto } = crearAlmacen(
      {},
      { fallarGetItem: () => true },
    )
    expect(leerEstadoVigente(almacenRoto, inicial)).toBe(inicial)
  })
})

import { describe, expect, it } from 'vitest'
import {
  CLAVE_ALMACEN_CARTERA,
  cargarCarteraSpot,
  guardarCarteraSpot,
} from './almacenCartera'
import {
  SALDO_INICIAL_USDT,
  aplicarResultadoCompra,
  aplicarResultadoVenta,
  crearEstadoInicial,
} from './carteraSpot'
import type { EstadoCarteraSpot } from './carteraSpot'
import {
  comprarActivo,
  venderActivo,
} from '../engine'
import type { ResultadoCartera } from '../engine'

function desenvolver<T>(resultado: ResultadoCartera<T>): T {
  if (!resultado.ok) {
    throw new Error(`Error inesperado: ${resultado.error}`)
  }

  return resultado.valor
}

function crearAlmacen(datosIniciales: Record<string, string> = {}) {
  const datos = new Map<string, string>(Object.entries(datosIniciales))

  const almacen: Storage = {
    get length() {
      return datos.size
    },
    clear() {
      datos.clear()
    },
    getItem(clave) {
      return datos.get(clave) ?? null
    },
    key(indice) {
      return [...datos.keys()][indice] ?? null
    },
    removeItem(clave) {
      datos.delete(clave)
    },
    setItem(clave, valor) {
      datos.set(clave, valor)
    },
  }

  return { almacen, datos }
}

function estadoConOperaciones(): EstadoCarteraSpot {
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

describe('cargarCarteraSpot', () => {
  it('empieza con 200 USDT cuando el almacenamiento está vacío', () => {
    const { almacen } = crearAlmacen()

    const estado = cargarCarteraSpot(almacen)

    expect(estado.cartera).toEqual({ saldo: SALDO_INICIAL_USDT, activos: [] })
    expect(estado.operaciones).toEqual([])
  })

  it('empieza con la cartera inicial si no hay almacenamiento disponible', () => {
    expect(cargarCarteraSpot(null)).toEqual(crearEstadoInicial())
    expect(cargarCarteraSpot()).toEqual(crearEstadoInicial())
  })

  it('guarda y recupera la cartera y su historial', () => {
    const { almacen, datos } = crearAlmacen()
    const estado = estadoConOperaciones()

    expect(guardarCarteraSpot(estado, almacen)).toBe(true)
    expect(datos.has(CLAVE_ALMACEN_CARTERA)).toBe(true)

    const recuperado = cargarCarteraSpot(almacen)

    expect(recuperado).toEqual(estado)
    expect(recuperado.operaciones).toHaveLength(2)
    expect(recuperado.cartera.saldo).toBeCloseTo(9599.2, 10)
  })

  it('no comparte referencias entre el estado guardado y el recuperado', () => {
    const { almacen } = crearAlmacen()
    const estado = estadoConOperaciones()
    guardarCarteraSpot(estado, almacen)

    const recuperado = cargarCarteraSpot(almacen)
    recuperado.cartera.saldo = 0
    recuperado.cartera.activos[0].cantidad = 0

    expect(cargarCarteraSpot(almacen)).toEqual(estado)
  })

  it.each([
    ['JSON dañado', '{esto no es json'],
    ['texto vacío', ''],
    ['null', 'null'],
    ['versión desconocida', JSON.stringify({ version: 2, cartera: {}, operaciones: [] })],
    [
      'operación con fecha fuera de rango',
      JSON.stringify({
        version: 1,
        cartera: { saldo: 100, activos: [] },
        operaciones: [
          {
            tipo: 'compra',
            simbolo: 'BTCUSDT',
            timestamp: 1e20,
            precio: 1,
            monto: 1,
            cantidad: 1,
            comision: 0.001,
            totalPagado: 1.001,
          },
        ],
      }),
    ],
    [
      'saldo negativo',
      JSON.stringify({
        version: 1,
        cartera: { saldo: -1, activos: [] },
        operaciones: [],
      }),
    ],
    [
      'saldo no numérico',
      JSON.stringify({
        version: 1,
        cartera: { saldo: '10000', activos: [] },
        operaciones: [],
      }),
    ],
    [
      'activo con cantidad cero',
      JSON.stringify({
        version: 1,
        cartera: {
          saldo: 100,
          activos: [{ simbolo: 'BTCUSDT', cantidad: 0, costoTotal: 10 }],
        },
        operaciones: [],
      }),
    ],
    [
      'activos duplicados',
      JSON.stringify({
        version: 1,
        cartera: {
          saldo: 100,
          activos: [
            { simbolo: 'BTCUSDT', cantidad: 1, costoTotal: 10 },
            { simbolo: 'BTCUSDT', cantidad: 1, costoTotal: 10 },
          ],
        },
        operaciones: [],
      }),
    ],
    [
      'historial que no es una lista',
      JSON.stringify({
        version: 1,
        cartera: { saldo: 100, activos: [] },
        operaciones: {},
      }),
    ],
    [
      'operación con tipo desconocido',
      JSON.stringify({
        version: 1,
        cartera: { saldo: 100, activos: [] },
        operaciones: [
          {
            tipo: 'transferencia',
            simbolo: 'BTCUSDT',
            timestamp: 1,
            precio: 1,
            cantidad: 1,
          },
        ],
      }),
    ],
    [
      'compra sin total pagado',
      JSON.stringify({
        version: 1,
        cartera: { saldo: 100, activos: [] },
        operaciones: [
          {
            tipo: 'compra',
            simbolo: 'BTCUSDT',
            timestamp: 1,
            precio: 1,
            monto: 1,
            cantidad: 1,
            comision: 0.001,
          },
        ],
      }),
    ],
    [
      'venta con ganancia no numérica',
      JSON.stringify({
        version: 1,
        cartera: { saldo: 100, activos: [] },
        operaciones: [
          {
            tipo: 'venta',
            simbolo: 'BTCUSDT',
            timestamp: 1,
            precio: 1,
            cantidad: 1,
            importeBruto: 1,
            comision: 0.001,
            importeNeto: 0.999,
            gananciaRealizada: 'mucho',
          },
        ],
      }),
    ],
  ])('vuelve a la cartera inicial con datos dañados: %s', (_caso, crudo) => {
    const { almacen } = crearAlmacen({
      [CLAVE_ALMACEN_CARTERA]: crudo,
    })

    expect(cargarCarteraSpot(almacen)).toEqual(crearEstadoInicial())
  })

  it('no rompe si leer del almacenamiento lanza un error', () => {
    const almacen = {
      getItem() {
        throw new Error('almacenamiento bloqueado')
      },
    } as unknown as Storage

    expect(cargarCarteraSpot(almacen)).toEqual(crearEstadoInicial())
  })
})

describe('guardarCarteraSpot', () => {
  it('devuelve false sin lanzar si el almacenamiento no está disponible o falla', () => {
    const estado = crearEstadoInicial()
    const almacenRoto = {
      setItem() {
        throw new Error('cuota superada')
      },
    } as unknown as Storage

    expect(guardarCarteraSpot(estado, null)).toBe(false)
    expect(guardarCarteraSpot(estado, almacenRoto)).toBe(false)
  })
})

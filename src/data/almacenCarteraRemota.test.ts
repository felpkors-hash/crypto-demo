import { describe, expect, it } from 'vitest'
import { comprarActivo } from '../engine'
import {
  deserializarEstadoCartera,
  esVersionValida,
  normalizarRegistroRemoto,
  serializarEstadoCartera,
} from './almacenCarteraRemota'
import {
  abrirPosicionEnCartera,
  aplicarCompraSpot,
  crearEstadoCarteraInicial,
} from './carteraUnificada'
import type { EstadoCartera } from './carteraUnificada'

function crearEstadoConDatos(): EstadoCartera {
  const creada = crearEstadoCarteraInicial()
  let estado = { ...creada, cartera: { ...creada.cartera, saldo: 10_000 } }
  const compra = comprarActivo(estado.cartera, 'BTCUSDT', 1000, 50_000, 100)
  if (!compra.ok) {
    throw new Error('No se pudo preparar la compra')
  }
  estado = aplicarCompraSpot(estado, compra.valor)

  const apertura = abrirPosicionEnCartera(estado, {
    id: 'pos-1',
    simbolo: 'ETHUSDT',
    lado: 'long',
    margin: 500,
    leverage: 5,
    precio: 2500,
    timestamp: 200,
  })
  if (!apertura.ok) {
    throw new Error('No se pudo preparar la posición')
  }
  return apertura.valor.estado
}

describe('almacenCarteraRemota', () => {
  it('serializa y deserializa un estado unificado válido sin perder datos', () => {
    const estado = crearEstadoConDatos()
    const serializado = serializarEstadoCartera(estado)

    expect(serializado.version).toBe(2)
    expect(deserializarEstadoCartera(serializado)).toEqual(estado)
  })

  it('conserva los identificadores de operaciones al persistir y recargar', () => {
    const estado = crearEstadoConDatos()
    estado.operaciones[0] = { ...estado.operaciones[0], id: 'op-unica' }
    estado.operacionesApalancadas[0] = {
      ...estado.operacionesApalancadas[0],
      id: 'op-apalancada-unica',
    }

    expect(
      deserializarEstadoCartera(
        JSON.parse(JSON.stringify(serializarEstadoCartera(estado))),
      ),
    ).toEqual(estado)
  })

  it('rechaza datos corruptos o con versión desconocida', () => {
    expect(deserializarEstadoCartera(null)).toBeNull()
    expect(deserializarEstadoCartera({})).toBeNull()
    expect(
      deserializarEstadoCartera({
        ...serializarEstadoCartera(crearEstadoCarteraInicial()),
        version: 99,
      }),
    ).toBeNull()
    expect(
      deserializarEstadoCartera({
        ...serializarEstadoCartera(crearEstadoCarteraInicial()),
        cartera: { saldo: -1, activos: [] },
      }),
    ).toBeNull()
  })

  it('valida números de versión como enteros positivos', () => {
    expect(esVersionValida(1)).toBe(true)
    expect(esVersionValida(42)).toBe(true)
    expect(esVersionValida(0)).toBe(false)
    expect(esVersionValida(-1)).toBe(false)
    expect(esVersionValida(1.5)).toBe(false)
    expect(esVersionValida('1')).toBe(false)
  })

  it('normaliza una fila válida de public.carteras y rechaza filas inválidas', () => {
    const estado = crearEstadoConDatos()
    const fila = {
      user_id: 'user-123',
      estado: serializarEstadoCartera(estado),
      version: 3,
      updated_at: '2026-12-27T08:00:00.000Z',
    }

    expect(normalizarRegistroRemoto(fila)).toEqual({
      userId: 'user-123',
      estado,
      version: 3,
      updatedAt: '2026-12-27T08:00:00.000Z',
    })

    expect(normalizarRegistroRemoto({ ...fila, user_id: '' })).toBeNull()
    expect(normalizarRegistroRemoto({ ...fila, version: 0 })).toBeNull()
    expect(normalizarRegistroRemoto({ ...fila, updated_at: '' })).toBeNull()
    expect(normalizarRegistroRemoto({ ...fila, estado: { version: 2 } })).toBeNull()
  })
})

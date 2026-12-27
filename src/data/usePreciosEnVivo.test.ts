import { describe, expect, it } from 'vitest'
import { SIMBOLOS_ACTIVOS } from './activos'
import { obtenerBloqueoOperacion, obtenerPrecioVigente } from './precios'
import {
  aplicarPrecioActivo,
  construirPreciosEnVivo,
  crearEstadoPreciosInicial,
} from './usePreciosEnVivo'

describe('estado de precios multi-activo', () => {
  it('crea el estado inicial con los cuatro activos sin precio', () => {
    const estado = crearEstadoPreciosInicial()

    for (const simbolo of SIMBOLOS_ACTIVOS) {
      expect(estado[simbolo]).toEqual({ precio: null, actualizadoEn: null })
    }
  })

  it('actualiza solo el activo del mensaje y no muta el estado anterior', () => {
    const inicial = crearEstadoPreciosInicial()
    const conEth = aplicarPrecioActivo(
      inicial,
      { simbolo: 'ETHUSDT', precio: 2500 },
      5000,
    )

    expect(conEth.ETHUSDT).toEqual({ precio: 2500, actualizadoEn: 5000 })
    expect(conEth.BTCUSDT).toEqual({ precio: null, actualizadoEn: null })
    expect(conEth.SOLUSDT).toEqual({ precio: null, actualizadoEn: null })
    expect(conEth.BNBUSDT).toEqual({ precio: null, actualizadoEn: null })
    expect(inicial.ETHUSDT).toEqual({ precio: null, actualizadoEn: null })
    expect(conEth).not.toBe(inicial)
  })

  it('construye precios por activo con su propia marca de tiempo y el estado de conexión', () => {
    let estado = crearEstadoPreciosInicial()
    estado = aplicarPrecioActivo(
      estado,
      { simbolo: 'BTCUSDT', precio: 50_000 },
      1000,
    )
    estado = aplicarPrecioActivo(
      estado,
      { simbolo: 'ETHUSDT', precio: 2500 },
      2000,
    )
    estado = aplicarPrecioActivo(
      estado,
      { simbolo: 'SOLUSDT', precio: 100 },
      3000,
    )
    estado = aplicarPrecioActivo(
      estado,
      { simbolo: 'BNBUSDT', precio: 600 },
      4000,
    )

    const precios = construirPreciosEnVivo(estado, {
      estado: 'conectado',
      intentosReconexion: 0,
    })

    expect(precios.BTCUSDT).toEqual({
      precio: 50_000,
      actualizadoEn: 1000,
      estado: 'conectado',
      intentosReconexion: 0,
    })
    expect(precios.ETHUSDT).toEqual({
      precio: 2500,
      actualizadoEn: 2000,
      estado: 'conectado',
      intentosReconexion: 0,
    })
    expect(precios.SOLUSDT.precio).toBe(100)
    expect(precios.BNBUSDT.precio).toBe(600)
  })

  it('bloquea cada activo según su propia actualización aunque la conexión combinada siga abierta', () => {
    let estado = crearEstadoPreciosInicial()
    estado = aplicarPrecioActivo(
      estado,
      { simbolo: 'BTCUSDT', precio: 50_000 },
      1000,
    )
    estado = aplicarPrecioActivo(
      estado,
      { simbolo: 'ETHUSDT', precio: 2500 },
      2000,
    )

    const precios = construirPreciosEnVivo(estado, {
      estado: 'conectado',
      intentosReconexion: 0,
    })

    expect(obtenerBloqueoOperacion(precios.BTCUSDT, 11_001)).toBe(
      'precio-desactualizado',
    )
    expect(obtenerPrecioVigente(precios.BTCUSDT, 11_001)).toBeNull()
    expect(obtenerBloqueoOperacion(precios.ETHUSDT, 11_001)).toBeNull()
    expect(obtenerBloqueoOperacion(precios.ETHUSDT, 12_000)).toBeNull()
    expect(obtenerPrecioVigente(precios.ETHUSDT, 12_000)).toBe(2500)
    expect(obtenerBloqueoOperacion(precios.ETHUSDT, 12_001)).toBe(
      'precio-desactualizado',
    )
    expect(obtenerBloqueoOperacion(precios.SOLUSDT, 2000)).toBe('sin-precio')

    const reconectando = construirPreciosEnVivo(estado, {
      estado: 'reconectando',
      intentosReconexion: 2,
    })
    expect(obtenerBloqueoOperacion(reconectando.ETHUSDT, 2000)).toBe(
      'sin-conexion',
    )
  })
})

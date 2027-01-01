import { describe, expect, it } from 'vitest'
import {
  esRutaPrivada,
  normalizarSimbolo,
  resolverRuta,
  rutaAUrl,
} from './rutas'

describe('rutas de la aplicación', () => {
  it('resuelve las rutas públicas principales', () => {
    expect(resolverRuta('/')).toEqual({ ruta: { nombre: 'mercados' } })
    expect(resolverRuta('/mercados/eth')).toEqual({
      ruta: { nombre: 'mercado', simbolo: 'ETHUSDT' },
    })
    expect(resolverRuta('/mercados/BTCUSDT')).toEqual({
      ruta: { nombre: 'mercado', simbolo: 'BTCUSDT' },
    })
    expect(resolverRuta('/operar')).toEqual({ ruta: { nombre: 'operar' } })
    expect(resolverRuta('/operar/sol')).toEqual({
      ruta: { nombre: 'operar', simbolo: 'SOLUSDT' },
    })
    expect(resolverRuta('/operar/sol?accion=vender')).toEqual({
      ruta: { nombre: 'operar', simbolo: 'SOLUSDT', accion: 'vender' },
    })
    expect(resolverRuta('/operar/sol?accion=desconocida')).toEqual({
      ruta: { nombre: 'operar', simbolo: 'SOLUSDT' },
    })
    expect(resolverRuta('/herramientas/proyeccion')).toEqual({
      ruta: { nombre: 'herramientas' },
    })
    expect(resolverRuta('/perfil')).toEqual({ ruta: { nombre: 'perfil' } })
    expect(resolverRuta('/informacion/privacidad')).toEqual({
      ruta: { nombre: 'privacidad' },
    })
  })

  it('resuelve las secciones privadas de cartera', () => {
    expect(resolverRuta('/cartera')).toEqual({
      ruta: { nombre: 'cartera', seccion: 'resumen' },
    })
    expect(resolverRuta('/cartera/seguimiento')).toEqual({
      ruta: { nombre: 'cartera', seccion: 'seguimiento' },
    })
    expect(resolverRuta('/cartera/actividad')).toEqual({
      ruta: { nombre: 'cartera', seccion: 'actividad' },
    })
    expect(esRutaPrivada({ nombre: 'cartera', seccion: 'resumen' })).toBe(true)
    expect(esRutaPrivada({ nombre: 'perfil' })).toBe(true)
    expect(esRutaPrivada({ nombre: 'mercados' })).toBe(false)
  })

  it('redirige rutas heredadas y alias', () => {
    expect(resolverRuta('/inicio')).toEqual({
      ruta: { nombre: 'mercados' },
      redirigirA: '/',
    })
    expect(resolverRuta('/mercados')).toEqual({
      ruta: { nombre: 'mercados' },
      redirigirA: '/',
    })
    expect(resolverRuta('/historial')).toEqual({
      ruta: { nombre: 'cartera', seccion: 'actividad' },
      redirigirA: '/cartera/actividad',
    })
    expect(resolverRuta('/como-funciona')).toEqual({
      ruta: { nombre: 'informacion' },
      redirigirA: '/informacion',
    })
    expect(resolverRuta('/herramientas')).toEqual({
      ruta: { nombre: 'herramientas' },
      redirigirA: '/herramientas/proyeccion',
    })
  })

  it('marca como no encontradas rutas desconocidas o símbolos inválidos', () => {
    expect(resolverRuta('/desconocida')).toEqual({
      ruta: { nombre: 'no-encontrada' },
    })
    expect(resolverRuta('/mercados/xyz')).toEqual({
      ruta: { nombre: 'no-encontrada' },
    })
    expect(resolverRuta('/cartera/otra')).toEqual({
      ruta: { nombre: 'no-encontrada' },
    })
  })

  it('construye URLs canónicas y normaliza símbolos', () => {
    expect(rutaAUrl({ nombre: 'mercados' })).toBe('/')
    expect(rutaAUrl({ nombre: 'perfil' })).toBe('/perfil')
    expect(rutaAUrl({ nombre: 'mercado', simbolo: 'BNBUSDT' })).toBe(
      '/mercados/bnb',
    )
    expect(rutaAUrl({ nombre: 'operar', simbolo: 'ETHUSDT' })).toBe(
      '/operar/ethusdt',
    )
    expect(
      rutaAUrl({ nombre: 'operar', simbolo: 'ETHUSDT', accion: 'comprar' }),
    ).toBe('/operar/ethusdt?accion=comprar')
    expect(rutaAUrl({ nombre: 'cartera', seccion: 'actividad' })).toBe(
      '/cartera/actividad',
    )
    expect(normalizarSimbolo('eth')).toBe('ETHUSDT')
    expect(normalizarSimbolo(' bnb ')).toBe('BNBUSDT')
    expect(normalizarSimbolo('nope')).toBeNull()
  })
})

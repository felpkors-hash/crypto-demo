import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { abrirPosicionEnCartera, crearEstadoCarteraInicial } from './carteraUnificada'
import { guardarCarteraUnificada } from './almacenCarteraUnificada'
import { evaluarMarksPendientes } from './liquidacionesAutomaticas'
import type { UltimosMarksEvaluados } from './liquidacionesAutomaticas'
import type { PrecioEnVivo, PreciosPorActivo } from './tipos'
import { useCartera } from './useCartera'
import type { UseCarteraResultado } from './useCartera'

function renderizarCartera(opciones: Parameters<typeof useCartera>[0]) {
  const resultado: { cartera?: UseCarteraResultado } = {}
  function Sonda() {
    resultado.cartera = useCartera(opciones)
    return null
  }
  renderToStaticMarkup(createElement(Sonda))
  const cartera = resultado.cartera
  if (cartera === undefined) {
    throw new Error('No se pudo inicializar la cartera de prueba')
  }
  return cartera
}

function crearAlmacenMemoria(): Storage {
  const datos = new Map<string, string>()
  return {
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
}

describe('resultado de liquidarPorMark', () => {
  it('deja pendiente un mark vigente con Supabase configurado y sin sesión', async () => {
    const cartera = renderizarCartera({
      remotoConfigurado: true,
      usuarioId: null,
    })
    const mark: PrecioEnVivo = {
      precio: 40_000,
      actualizadoEn: 1000,
      estado: 'conectado',
      intentosReconexion: 0,
    }
    const marks: PreciosPorActivo = {
      BTCUSDT: mark,
      ETHUSDT: { ...mark, precio: null, actualizadoEn: null },
      SOLUSDT: { ...mark, precio: null, actualizadoEn: null },
      BNBUSDT: { ...mark, precio: null, actualizadoEn: null },
      ADAUSDT: { ...mark, precio: null, actualizadoEn: null },
      DOTUSDT: { ...mark, precio: null, actualizadoEn: null },
      DOGEUSDT: { ...mark, precio: null, actualizadoEn: null },
      POLUSDT: { ...mark, precio: null, actualizadoEn: null },
      PAXGUSDT: { ...mark, precio: null, actualizadoEn: null },
    }
    const evaluados: UltimosMarksEvaluados = {}

    await expect(
      cartera.liquidarPorMark('BTCUSDT', mark, 1500),
    ).resolves.toEqual({
      estado: 'pendiente',
      motivo: 'sin-sesion',
    })

    expect(
      evaluarMarksPendientes(
        marks,
        1500,
        evaluados,
        0,
        () => 0,
        cartera.liquidarPorMark,
      ),
    ).toBe(1)
    await Promise.resolve()
    expect(evaluados.BTCUSDT?.estado).toBe('pendiente')
    expect(
      evaluarMarksPendientes(
        marks,
        1500,
        evaluados,
        0,
        () => 0,
        cartera.liquidarPorMark,
      ),
    ).toBe(0)
  })

  it('distingue la cartera remota que todavía se está cargando', async () => {
    const cartera = renderizarCartera({
      remotoConfigurado: true,
      repositorio: {
        cargar: async () => ({ ok: true, valor: null }),
        crear: async () => {
          throw new Error('No se esperaba crear en el render de servidor')
        },
        guardar: async () => {
          throw new Error('No se esperaba guardar en el render de servidor')
        },
      },
      usuarioId: 'usuario-prueba',
      versionSesion: 1,
    })

    await expect(
      cartera.liquidarPorMark(
        'BTCUSDT',
        {
          precio: 40_000,
          actualizadoEn: 1000,
          estado: 'conectado',
          intentosReconexion: 0,
        },
        1500,
      ),
    ).resolves.toEqual({
      estado: 'pendiente',
      motivo: 'cargando',
    })
  })

  it('mantiene el procesamiento local cuando Supabase no está configurado', async () => {
    const almacen = crearAlmacenMemoria()
    const creada = crearEstadoCarteraInicial()
    const inicialPrueba = { ...creada, cartera: { ...creada.cartera, saldo: 10_000 } }
    const apertura = abrirPosicionEnCartera(inicialPrueba, {
      id: 'posicion-local',
      simbolo: 'BTCUSDT',
      lado: 'long',
      margin: 1000,
      leverage: 10,
      precio: 50_000,
      timestamp: 100,
    })
    if (!apertura.ok) {
      throw new Error('No se pudo crear la posición local de prueba')
    }
    guardarCarteraUnificada(apertura.valor.estado, almacen)
    vi.stubGlobal('window', { localStorage: almacen })

    try {
      const cartera = renderizarCartera({ remotoConfigurado: false })
      await expect(
        cartera.liquidarPorMark(
          'BTCUSDT',
          {
            precio: 40_000,
            actualizadoEn: 1000,
            estado: 'conectado',
            intentosReconexion: 0,
          },
          1500,
        ),
      ).resolves.toMatchObject({
        estado: 'procesada',
        liquidadas: [{ posicion: { id: 'posicion-local' } }],
      })
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

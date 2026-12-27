import type { User } from '@supabase/supabase-js'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { comprarActivo } from '../engine'
import { ContextoCartera } from '../data/contextoCartera'
import type { CarteraApp } from '../data/contextoCartera'
import {
  aplicarCompraSpot,
  crearEstadoCarteraInicial,
} from '../data/carteraUnificada'
import type { PreciosPorActivo } from '../data/tipos'
import { AvisoSincronizacion } from './AvisoSincronizacion'
import { DialogoMigracion } from './DialogoMigracion'
import { formatearUsdt } from './formato'
import { PanelAcceso } from './PanelAcceso'

const precios: PreciosPorActivo = {
  BTCUSDT: { precio: 50_000, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
  ETHUSDT: { precio: 2500, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
  SOLUSDT: { precio: 150, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
  BNBUSDT: { precio: 600, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
}

const usuarioFalso = {
  id: 'user-1',
  email: 'ana@ejemplo.com',
} as User

function crearContexto(sobreescritura: Partial<CarteraApp> = {}): CarteraApp {
  return {
    estado: crearEstadoCarteraInicial(),
    modoSincronizacion: 'local',
    cargandoCartera: false,
    guardando: false,
    resultadoIncierto: false,
    avisoSincronizacion: null,
    migracionPendiente: null,
    limpiarAvisoSincronizacion: () => undefined,
    confirmarSubirLocal: async () => true,
    confirmarEmpezarNueva: async () => true,
    recargarCartera: async () => undefined,
    limpiarSesion: () => undefined,
    comprar: async () => ({ ok: false, error: 'PRECIO_INVALIDO' }),
    vender: async () => ({ ok: false, error: 'PRECIO_INVALIDO' }),
    abrir: async () => ({ ok: false, error: 'PRECIO_INVALIDO' }),
    cerrar: async () => ({ ok: false, error: 'POSICION_NO_ENCONTRADA' }),
    cerrarParcial: async () => ({ ok: false, error: 'POSICION_NO_ENCONTRADA' }),
    liquidarPorMark: async () => ({ liquidadas: [], guardado: true, conflicto: false }),
    reiniciar: async () => ({ ok: true, valor: undefined }),
    auth: {
      configurado: false,
      cargando: false,
      usuario: null,
      iniciarSesion: async () => ({ ok: true }),
      registrarse: async () => ({ ok: true }),
      cerrarSesion: async () => ({ ok: true }),
    },
    spot: precios,
    mark: precios,
    ahora: 2000,
    ...sobreescritura,
  }
}

describe('UI de acceso y sincronización', () => {
  it('no muestra controles de sesión cuando Supabase no está configurado', () => {
    const html = renderToStaticMarkup(
      <ContextoCartera.Provider value={crearContexto()}>
        <PanelAcceso />
        <AvisoSincronizacion />
        <DialogoMigracion />
      </ContextoCartera.Provider>,
    )

    expect(html).toBe('')
  })

  it('muestra botón de iniciar sesión y aviso informativo cuando falta sesión', () => {
    const contexto = crearContexto({
      auth: {
        configurado: true,
        cargando: false,
        usuario: null,
        iniciarSesion: async () => ({ ok: true }),
        registrarse: async () => ({ ok: true }),
        cerrarSesion: async () => ({ ok: true }),
      },
    })

    const html = renderToStaticMarkup(
      <ContextoCartera.Provider value={contexto}>
        <PanelAcceso />
        <AvisoSincronizacion />
      </ContextoCartera.Provider>,
    )

    expect(html).toContain('Iniciar sesión')
    expect(html).toContain('sincronizar tu cartera')
  })

  it('muestra el correo y el botón de cerrar sesión cuando el usuario está conectado', () => {
    const contexto = crearContexto({
      modoSincronizacion: 'remoto',
      auth: {
        configurado: true,
        cargando: false,
        usuario: usuarioFalso,
        iniciarSesion: async () => ({ ok: true }),
        registrarse: async () => ({ ok: true }),
        cerrarSesion: async () => ({ ok: true }),
      },
    })

    const html = renderToStaticMarkup(
      <ContextoCartera.Provider value={contexto}>
        <PanelAcceso />
      </ContextoCartera.Provider>,
    )

    expect(html).toContain('ana@ejemplo.com')
    expect(html).toContain('Mi perfil')
    expect(html).toContain('Cerrar sesión')
  })

  it('muestra el diálogo de confirmación para subir la cartera local sin sobrescribir automáticamente', () => {
    const inicial = crearEstadoCarteraInicial()
    const compra = comprarActivo(inicial.cartera, 'BTCUSDT', 1000, 50_000, 100)
    if (!compra.ok) {
      throw new Error('No se pudo crear cartera local')
    }
    const estadoLocal = aplicarCompraSpot(inicial, compra.valor)

    const contexto = crearContexto({
      modoSincronizacion: 'remoto',
      migracionPendiente: estadoLocal,
      auth: {
        configurado: true,
        cargando: false,
        usuario: usuarioFalso,
        iniciarSesion: async () => ({ ok: true }),
        registrarse: async () => ({ ok: true }),
        cerrarSesion: async () => ({ ok: true }),
      },
    })

    const html = renderToStaticMarkup(
      <ContextoCartera.Provider value={contexto}>
        <DialogoMigracion />
      </ContextoCartera.Provider>,
    )

    expect(html).toContain('¿Subir tu cartera local?')
    expect(html).toContain('Subir mi cartera local')
    expect(html).toContain('Empezar con una cartera nueva')
    expect(html).toContain(`${formatearUsdt(8999.5)} USDT`)
  })

  it('muestra alertas de sincronización y permite reintentar', () => {
    const contexto = crearContexto({
      modoSincronizacion: 'remoto',
      avisoSincronizacion: 'Tu cartera cambió en otro dispositivo. Ya la actualizamos.',
      auth: {
        configurado: true,
        cargando: false,
        usuario: usuarioFalso,
        iniciarSesion: async () => ({ ok: true }),
        registrarse: async () => ({ ok: true }),
        cerrarSesion: async () => ({ ok: true }),
      },
    })

    const html = renderToStaticMarkup(
      <ContextoCartera.Provider value={contexto}>
        <AvisoSincronizacion />
      </ContextoCartera.Provider>,
    )

    expect(html).toContain('Tu cartera cambió en otro dispositivo')
    expect(html).toContain('Reintentar')
    expect(html).toContain('Cerrar')
  })

  it('mantiene Reintentar y oculta Cerrar cuando el resultado es incierto', () => {
    const contexto = crearContexto({
      modoSincronizacion: 'remoto',
      resultadoIncierto: true,
      avisoSincronizacion:
        'No se pudo confirmar si la operación se guardó. Recarga la cartera antes de volver a operar.',
      auth: {
        configurado: true,
        cargando: false,
        usuario: usuarioFalso,
        iniciarSesion: async () => ({ ok: true }),
        registrarse: async () => ({ ok: true }),
        cerrarSesion: async () => ({ ok: true }),
      },
    })

    const html = renderToStaticMarkup(
      <ContextoCartera.Provider value={contexto}>
        <AvisoSincronizacion />
      </ContextoCartera.Provider>,
    )

    expect(html).toContain('Reintentar')
    expect(html).not.toContain('>Cerrar</button>')
  })
})

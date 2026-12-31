import type { User } from '@supabase/supabase-js'
import { fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { comprarActivo } from '../engine'
import { ContextoAuth } from '../data/contextoAuth'
import { ContextoCartera } from '../data/contextoCartera'
import type { CarteraApp } from '../data/contextoCartera'
import {
  aplicarCompraSpot,
  crearEstadoCarteraInicial,
} from '../data/carteraUnificada'
import type { EstadoAuth } from '../data/useAuth'
import { AvisoSincronizacion } from './AvisoSincronizacion'
import { DialogoMigracion } from './DialogoMigracion'
import { formatearUsdt } from './formato'
import { PanelAcceso } from './PanelAcceso'

const usuarioFalso = {
  id: 'user-1',
  email: 'ana@ejemplo.com',
} as User

function crearAuth(sobreescritura: Partial<EstadoAuth> = {}): EstadoAuth {
  return {
    configurado: false,
    cargando: false,
    usuario: null,
    iniciarSesion: async () => ({ ok: true }),
    registrarse: async () => ({ ok: true }),
    cerrarSesion: async () => ({ ok: true }),
    ...sobreescritura,
  }
}

function crearCartera(
  sobreescritura: Partial<CarteraApp> = {},
): CarteraApp {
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
    liquidarPorMark: async () => ({ estado: 'procesada', liquidadas: [] }),
    reiniciar: async () => ({ ok: true, valor: undefined }),
    ...sobreescritura,
  }
}

function Proveedores({
  auth,
  cartera,
  children,
}: {
  auth: EstadoAuth
  cartera?: CarteraApp | null
  children: React.ReactNode
}) {
  const contenido =
    cartera === undefined || cartera === null ? (
      children
    ) : (
      <ContextoCartera.Provider value={cartera}>
        {children}
      </ContextoCartera.Provider>
    )

  return (
    <ContextoAuth.Provider value={auth}>{contenido}</ContextoAuth.Provider>
  )
}

describe('UI de acceso y sincronización', () => {
  it('no muestra controles de sesión cuando Supabase no está configurado', () => {
    const html = renderToStaticMarkup(
      <Proveedores auth={crearAuth()} cartera={crearCartera()}>
        <PanelAcceso />
        <AvisoSincronizacion />
        <DialogoMigracion />
      </Proveedores>,
    )

    expect(html).toBe('')
  })

  it('muestra iniciar sesión sin pedir sincronizar la cartera a usuarios anónimos', () => {
    const html = renderToStaticMarkup(
      <Proveedores
        auth={crearAuth({ configurado: true })}
        cartera={null}
      >
        <PanelAcceso />
        <AvisoSincronizacion />
      </Proveedores>,
    )

    expect(html).toContain('Iniciar sesión')
    expect(html).not.toContain('sincronizar tu cartera')
  })

  it('marca los campos requeridos y muestra errores accesibles al enviar el acceso vacío', () => {
    render(
      <Proveedores auth={crearAuth({ configurado: true })}>
        <PanelAcceso />
      </Proveedores>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }))
    const form = document.body.querySelector('form.auth-form')
    if (form === null) throw new Error('No se encontró el formulario de acceso')
    fireEvent.submit(form)

    const correo = screen.getByLabelText(/Correo electrónico/)
    expect(correo.getAttribute('required')).not.toBeNull()
    expect(correo.getAttribute('aria-invalid')).toBe('true')
    const erroresCampos = Array.from(
      document.body.querySelectorAll('.auth-form .formulario-error'),
    ).filter((elemento) => elemento.textContent === 'Este campo es obligatorio.')
    expect(erroresCampos).toHaveLength(2)
    expect(screen.getByRole('alert').textContent).toContain(
      'Revisa los campos marcados e inténtalo de nuevo.',
    )

    fireEvent.click(screen.getByRole('tab', { name: 'Registrarse' }))
    fireEvent.submit(form)
    const camposRegistro = Array.from(
      document.body.querySelectorAll('.auth-form input[required]'),
    )
    expect(camposRegistro).toHaveLength(8)
    expect(
      camposRegistro.every((campo) => campo.getAttribute('aria-invalid') === 'true'),
    ).toBe(true)
    expect(document.body.querySelectorAll('.auth-form .formulario-error')).toHaveLength(8)
  })

  it('muestra el correo y el botón de cerrar sesión cuando el usuario está conectado', () => {
    const html = renderToStaticMarkup(
      <Proveedores
        auth={crearAuth({ configurado: true, usuario: usuarioFalso })}
      >
        <PanelAcceso />
      </Proveedores>,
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

    const html = renderToStaticMarkup(
      <Proveedores
        auth={crearAuth({ configurado: true, usuario: usuarioFalso })}
        cartera={crearCartera({
          modoSincronizacion: 'remoto',
          migracionPendiente: estadoLocal,
        })}
      >
        <DialogoMigracion />
      </Proveedores>,
    )

    expect(html).toContain('¿Subir tu cartera local?')
    expect(html).toContain('Subir mi cartera local')
    expect(html).toContain('Empezar con una cartera nueva')
    expect(html).toContain(`${formatearUsdt(8999.5)} USDT`)
  })

  it('muestra alertas de sincronización y permite reintentar con sesión activa', () => {
    const html = renderToStaticMarkup(
      <Proveedores
        auth={crearAuth({ configurado: true, usuario: usuarioFalso })}
        cartera={crearCartera({
          modoSincronizacion: 'remoto',
          avisoSincronizacion:
            'Tu cartera cambió en otro dispositivo. Ya la actualizamos.',
        })}
      >
        <AvisoSincronizacion />
      </Proveedores>,
    )

    expect(html).toContain('Tu cartera cambió en otro dispositivo')
    expect(html).toContain('Reintentar')
    expect(html).toContain('Cerrar')
  })

  it('mantiene Reintentar y oculta Cerrar cuando el resultado es incierto', () => {
    const html = renderToStaticMarkup(
      <Proveedores
        auth={crearAuth({ configurado: true, usuario: usuarioFalso })}
        cartera={crearCartera({
          modoSincronizacion: 'remoto',
          resultadoIncierto: true,
          avisoSincronizacion:
            'No se pudo confirmar si la operación se guardó. Recarga la cartera antes de volver a operar.',
        })}
      >
        <AvisoSincronizacion />
      </Proveedores>,
    )

    expect(html).toContain('Reintentar')
    expect(html).not.toContain('>Cerrar</button>')
  })
})

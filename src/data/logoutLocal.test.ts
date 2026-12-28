import type { User } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import { crearContadorSesion } from './sincronizacionCartera'
import { crearLogoutLocal, obtenerUsuarioDeSesion } from './logoutLocal'

const usuarioUno = { id: 'usuario-1' } as User
const usuarioDos = { id: 'usuario-2' } as User

function crearEscenario(opciones?: {
  signOut?: (opciones: { scope: 'local' }) => Promise<{
    error: { message: string } | null
  }>
  getSession?: () => Promise<{
    data: { session: { user: User } | null }
    error?: { message: string } | null
  }>
}) {
  const contador = crearContadorSesion()
  contador.actualizarUsuario(usuarioUno.id)
  let usuario: User | null = usuarioUno
  let limpiezas = 0
  const registrarUsuario = (siguiente: User | null) => {
    contador.actualizarUsuario(siguiente?.id ?? null)
    usuario = siguiente
  }
  const cliente = {
    signOut:
      opciones?.signOut ??
      vi.fn(async () => ({ error: null })),
    getSession:
      opciones?.getSession ??
      vi.fn(async () => ({
        data: { session: { user: usuarioUno } },
      })),
  }
  const cerrarSesion = crearLogoutLocal({
    cliente,
    obtenerEstado: () => ({
      usuarioId: usuario?.id ?? null,
      version: contador.obtener(),
    }),
    registrarUsuario,
    limpiarAlmacenLocal: () => {
      limpiezas += 1
    },
    traducirError: (mensaje) => `Error: ${mensaje}`,
    alIniciar: () => undefined,
    alFinalizar: () => undefined,
  })

  return {
    cliente,
    contador,
    cerrarSesion,
    obtenerUsuario: () => usuario,
    obtenerLimpiezas: () => limpiezas,
    registrarUsuario,
  }
}

describe('logout local', () => {
  it('cierra solo la sesión local y limpia los datos tras confirmación', async () => {
    const signOut = vi.fn(async (_opciones: { scope: 'local' }) => ({
      error: null,
    }))
    const escenario = crearEscenario({ signOut })

    await expect(escenario.cerrarSesion()).resolves.toEqual({ ok: true })

    expect(signOut).toHaveBeenCalledWith({ scope: 'local' })
    expect(escenario.obtenerUsuario()).toBeNull()
    expect(escenario.obtenerLimpiezas()).toBe(1)
  })

  it('conserva y recupera la sesión si Supabase devuelve un error', async () => {
    const escenario = crearEscenario({
      signOut: async (_opciones) => ({
        error: { message: 'logout failed' },
      }),
      getSession: async () => ({
        data: { session: { user: usuarioUno } },
      }),
    })

    await expect(escenario.cerrarSesion()).resolves.toEqual({
      ok: false,
      error: 'Error: logout failed',
    })
    expect(escenario.obtenerUsuario()).toBe(usuarioUno)
    expect(escenario.obtenerLimpiezas()).toBe(0)
  })

  it('restaura la sesión persistida si el evento local precede a un error', async () => {
    const escenario = crearEscenario()
    escenario.cliente.signOut = async (_opciones) => {
      escenario.registrarUsuario(null)
      return { error: { message: 'logout failed' } }
    }

    await expect(escenario.cerrarSesion()).resolves.toEqual({
      ok: false,
      error: 'Error: logout failed',
    })
    expect(escenario.obtenerUsuario()).toBe(usuarioUno)
    expect(escenario.obtenerLimpiezas()).toBe(0)
  })

  it('recupera la sesión persistida después de recrear la aplicación', async () => {
    const cliente = {
      getSession: vi.fn(async () => ({
        data: { session: { user: usuarioUno } },
      })),
    }

    await expect(obtenerUsuarioDeSesion(cliente)).resolves.toBe(usuarioUno)
    expect(cliente.getSession).toHaveBeenCalledOnce()
  })

  it('ignora el segundo cierre mientras la primera petición sigue pendiente', async () => {
    let resolver: (resultado: { error: null }) => void = () => undefined
    const signOut = vi.fn(
      () =>
        new Promise<{ error: null }>((resolve) => {
          resolver = resolve
        }),
    )
    const escenario = crearEscenario({ signOut })

    const primera = escenario.cerrarSesion()
    await expect(escenario.cerrarSesion()).resolves.toBeNull()
    expect(signOut).toHaveBeenCalledOnce()

    resolver({ error: null })
    await expect(primera).resolves.toEqual({ ok: true })
  })

  it('invalida la sincronización en curso al completar el logout', async () => {
    const escenario = crearEscenario()
    const versionOperacion = escenario.contador.obtener()
    let terminarSincronizacion: () => void = () => undefined
    let estadoAplicado = false
    const sincronizacion = new Promise<void>((resolver) => {
      terminarSincronizacion = resolver
    }).then(() => {
      if (escenario.contador.esVigente(versionOperacion)) {
        estadoAplicado = true
      }
    })

    await escenario.cerrarSesion()
    terminarSincronizacion()
    await sincronizacion

    expect(estadoAplicado).toBe(false)
  })

  it('permite iniciar sesión de nuevo después del cierre', async () => {
    const escenario = crearEscenario()
    const versionAnterior = escenario.contador.obtener()

    await escenario.cerrarSesion()
    escenario.registrarUsuario(usuarioUno)

    expect(escenario.obtenerUsuario()).toBe(usuarioUno)
    expect(escenario.contador.esVigente(versionAnterior)).toBe(false)
    expect(escenario.contador.esVigente(escenario.contador.obtener())).toBe(
      true,
    )
  })

  it('no deja que una respuesta antigua de logout cierre la sesión de otro usuario', async () => {
    let resolver: (resultado: { error: null }) => void = () => undefined
    const escenario = crearEscenario({
      signOut: (_opciones) =>
        new Promise<{ error: null }>((resolve) => {
          resolver = resolve
        }),
    })

    const logoutPendiente = escenario.cerrarSesion()
    escenario.registrarUsuario(usuarioDos)
    resolver({ error: null })

    await expect(logoutPendiente).resolves.toEqual({ ok: true })
    expect(escenario.obtenerUsuario()).toBe(usuarioDos)
    expect(escenario.obtenerLimpiezas()).toBe(0)
  })
})

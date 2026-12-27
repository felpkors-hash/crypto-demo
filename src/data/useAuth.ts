import { useCallback, useEffect, useState } from 'react'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { limpiarAlmacenLocalSesion } from './sincronizacionCartera'
import { supabase as clientePorDefecto } from './supabase'

export type ResultadoAuth =
  | { ok: true; requiereConfirmacionCorreo?: boolean }
  | { ok: false; error: string }

export type EstadoAuth = {
  configurado: boolean
  cargando: boolean
  usuario: User | null
  iniciarSesion: (email: string, password: string) => Promise<ResultadoAuth>
  registrarse: (email: string, password: string) => Promise<ResultadoAuth>
  cerrarSesion: () => Promise<ResultadoAuth>
}

function traducirErrorAuth(mensaje: string): string {
  const texto = mensaje.toLowerCase()

  if (texto.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos.'
  }

  if (texto.includes('email not confirmed')) {
    return 'Confirma tu correo electrónico antes de iniciar sesión.'
  }

  if (texto.includes('already registered')) {
    return 'Ese correo ya está registrado.'
  }

  if (texto.includes('password')) {
    return 'La contraseña no cumple los requisitos mínimos.'
  }

  if (texto.includes('fetch') || texto.includes('network')) {
    return 'No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.'
  }

  return 'No se pudo completar la operación de sesión.'
}

export function useAuth(
  cliente: SupabaseClient | null = clientePorDefecto,
): EstadoAuth {
  const [cargando, setCargando] = useState(cliente !== null)
  const [usuario, setUsuario] = useState<User | null>(null)

  useEffect(() => {
    if (!cliente) {
      return
    }

    let activo = true

    void cliente.auth
      .getSession()
      .then(({ data }) => {
        if (!activo) {
          return
        }
        setUsuario(data.session?.user ?? null)
        setCargando(false)
      })
      .catch(() => {
        if (!activo) {
          return
        }
        setUsuario(null)
        setCargando(false)
      })

    const { data: suscripcion } = cliente.auth.onAuthStateChange(
      (_evento, sesion) => {
        if (!activo) {
          return
        }
        setUsuario(sesion?.user ?? null)
        setCargando(false)
      },
    )

    return () => {
      activo = false
      suscripcion.subscription.unsubscribe()
    }
  }, [cliente])

  const iniciarSesion = useCallback(
    async (email: string, password: string): Promise<ResultadoAuth> => {
      if (!cliente) {
        return { ok: false, error: 'Supabase no está configurado.' }
      }

      const { error } = await cliente.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        return { ok: false, error: traducirErrorAuth(error.message) }
      }

      return { ok: true }
    },
    [cliente],
  )

  const registrarse = useCallback(
    async (email: string, password: string): Promise<ResultadoAuth> => {
      if (!cliente) {
        return { ok: false, error: 'Supabase no está configurado.' }
      }

      const { data, error } = await cliente.auth.signUp({
        email: email.trim(),
        password,
      })

      if (error) {
        return { ok: false, error: traducirErrorAuth(error.message) }
      }

      return {
        ok: true,
        requiereConfirmacionCorreo: data.session === null,
      }
    },
    [cliente],
  )

  const cerrarSesion = useCallback(async (): Promise<ResultadoAuth> => {
    if (!cliente) {
      return { ok: true }
    }

    const { error } = await cliente.auth.signOut()

    limpiarAlmacenLocalSesion()
    setUsuario(null)

    if (error) {
      return { ok: false, error: traducirErrorAuth(error.message) }
    }

    return { ok: true }
  }, [cliente])

  return {
    configurado: cliente !== null,
    cargando,
    usuario,
    iniciarSesion,
    registrarse,
    cerrarSesion,
  }
}

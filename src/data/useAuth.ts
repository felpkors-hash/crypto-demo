import { useCallback, useEffect, useRef, useState } from 'react'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import {
  crearContadorSesion,
  limpiarAlmacenLocalSesion,
} from './sincronizacionCartera'
import { supabase as clientePorDefecto } from './supabase'

export type ResultadoAuth =
  | { ok: true; requiereConfirmacionCorreo?: boolean }
  | { ok: false; error: string }

export type EstadoAuth = {
  configurado: boolean
  cargando: boolean
  usuario: User | null
  versionSesion?: number
  obtenerVersionSesion?: () => number
  iniciarSesion: (email: string, password: string) => Promise<ResultadoAuth>
  registrarse: (
    email: string,
    password: string,
    perfil: { nombre: string; apellido: string; contacto: string },
  ) => Promise<ResultadoAuth>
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
  const [versionSesion, setVersionSesion] = useState(0)
  const contadorSesionRef = useRef(crearContadorSesion())
  const registrarUsuario = useCallback((siguiente: User | null) => {
    if (contadorSesionRef.current.actualizarUsuario(siguiente?.id ?? null)) {
      setVersionSesion(contadorSesionRef.current.obtener())
    }
    setUsuario(siguiente)
  }, [])

  useEffect(() => {
    if (!cliente) {
      return
    }

    let activo = true
    const versionInicial = contadorSesionRef.current.obtener()

    void cliente.auth
      .getSession()
      .then(({ data }) => {
        if (
          !activo ||
          contadorSesionRef.current.obtener() !== versionInicial
        ) {
          return
        }
        registrarUsuario(data.session?.user ?? null)
        setCargando(false)
      })
      .catch(() => {
        if (
          !activo ||
          contadorSesionRef.current.obtener() !== versionInicial
        ) {
          return
        }
        registrarUsuario(null)
        setCargando(false)
      })

    const { data: suscripcion } = cliente.auth.onAuthStateChange(
      (_evento, sesion) => {
        if (!activo) {
          return
        }
        registrarUsuario(sesion?.user ?? null)
        setCargando(false)
      },
    )

    return () => {
      activo = false
      suscripcion.subscription.unsubscribe()
    }
  }, [cliente, registrarUsuario])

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
    async (
      email: string,
      password: string,
      perfil: { nombre: string; apellido: string; contacto: string },
    ): Promise<ResultadoAuth> => {
      if (!cliente) {
        return { ok: false, error: 'Supabase no está configurado.' }
      }

      const { data, error } = await cliente.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            nombre: perfil.nombre.trim(),
            apellido: perfil.apellido.trim(),
            contacto: perfil.contacto.trim(),
          },
        },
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

    registrarUsuario(null)
    try {
      const { error } = await cliente.auth.signOut()
      if (error) {
        return { ok: false, error: traducirErrorAuth(error.message) }
      }

      return { ok: true }
    } catch (error: unknown) {
      return {
        ok: false,
        error: traducirErrorAuth(
          error instanceof Error ? error.message : '',
        ),
      }
    } finally {
      registrarUsuario(null)
      limpiarAlmacenLocalSesion()
    }
  }, [cliente, registrarUsuario])

  const obtenerVersionSesion = useCallback(
    () => contadorSesionRef.current.obtener(),
    [],
  )

  return {
    configurado: cliente !== null,
    cargando,
    usuario,
    versionSesion,
    obtenerVersionSesion,
    iniciarSesion,
    registrarse,
    cerrarSesion,
  }
}

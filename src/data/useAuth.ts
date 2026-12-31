import { useCallback, useEffect, useRef, useState } from 'react'
import type { SupabaseClient, User } from '@supabase/supabase-js'
import { crearLogoutLocal, obtenerUsuarioDeSesion } from './logoutLocal'
import {
  crearContadorSesion,
  limpiarAlmacenLocalSesion,
} from './sincronizacionCartera'
import { supabase as clientePorDefecto } from './supabase'
import type { PerfilInversor } from './perfilInversor'

export type ResultadoAuth =
  | { ok: true; requiereConfirmacionCorreo?: boolean }
  | { ok: false; error: string }

export type PerfilRegistro = {
  nombre: string
  apellido: string
  contacto: string
  fecha_nacimiento: string
  numero_cuenta: string
  perfil_inversor: PerfilInversor
}

export function crearMetadataRegistro(perfil: PerfilRegistro): PerfilRegistro {
  return {
    nombre: perfil.nombre.trim(),
    apellido: perfil.apellido.trim(),
    contacto: perfil.contacto.trim(),
    fecha_nacimiento: perfil.fecha_nacimiento,
    numero_cuenta: perfil.numero_cuenta,
    perfil_inversor: perfil.perfil_inversor,
  }
}

export type EstadoAuth = {
  configurado: boolean
  cargando: boolean
  usuario: User | null
  cerrandoSesion?: boolean
  versionSesion?: number
  obtenerVersionSesion?: () => number
  iniciarSesion: (email: string, password: string) => Promise<ResultadoAuth>
  registrarse: (
    email: string,
    password: string,
    perfil: PerfilRegistro,
  ) => Promise<ResultadoAuth>
  cerrarSesion: () => Promise<ResultadoAuth | null>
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
  const [cerrandoSesion, setCerrandoSesion] = useState(false)
  const contadorSesionRef = useRef(crearContadorSesion())
  const usuarioRef = useRef<User | null>(null)
  const logoutEnCursoRef = useRef(false)
  const registrarUsuario = useCallback((siguiente: User | null) => {
    if (contadorSesionRef.current.actualizarUsuario(siguiente?.id ?? null)) {
      setVersionSesion(contadorSesionRef.current.obtener())
    }
    usuarioRef.current = siguiente
    setUsuario(siguiente)
  }, [])

  useEffect(() => {
    if (!cliente) {
      return
    }

    let activo = true
    const versionInicial = contadorSesionRef.current.obtener()

    void obtenerUsuarioDeSesion(cliente.auth)
      .then((usuarioInicial) => {
        if (
          !activo ||
          contadorSesionRef.current.obtener() !== versionInicial
        ) {
          return
        }
        registrarUsuario(usuarioInicial)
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
      perfil: PerfilRegistro,
    ): Promise<ResultadoAuth> => {
      if (!cliente) {
        return { ok: false, error: 'Supabase no está configurado.' }
      }

      const { data, error } = await cliente.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: crearMetadataRegistro(perfil),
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

  const cerrarSesion = useCallback(async (): Promise<ResultadoAuth | null> => {
    if (!cliente) {
      return { ok: true }
    }

    if (logoutEnCursoRef.current) {
      return null
    }

    logoutEnCursoRef.current = true
    setCerrandoSesion(true)
    try {
      const cerrarLocal = crearLogoutLocal({
        cliente: cliente.auth,
        obtenerEstado: () => ({
          usuarioId: usuarioRef.current?.id ?? null,
          version: contadorSesionRef.current.obtener(),
        }),
        registrarUsuario,
        limpiarAlmacenLocal: limpiarAlmacenLocalSesion,
        traducirError: traducirErrorAuth,
        alIniciar: () => undefined,
        alFinalizar: () => undefined,
      })
      return await cerrarLocal()
    } finally {
      logoutEnCursoRef.current = false
      setCerrandoSesion(false)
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
    cerrandoSesion,
    versionSesion,
    obtenerVersionSesion,
    iniciarSesion,
    registrarse,
    cerrarSesion,
  }
}

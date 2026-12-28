import type { User } from '@supabase/supabase-js'

type ResultadoLogout = { ok: true } | { ok: false; error: string }

type ClienteLogoutLocal = {
  signOut: (opciones: { scope: 'local' }) => Promise<{
    error: { message: string } | null
  }>
  getSession: () => Promise<{
    data: { session: { user: User } | null }
    error?: { message: string } | null
  }>
}

export type EstadoSesionLogout = {
  usuarioId: string | null
  version: number
}

type DependenciasLogoutLocal = {
  cliente: ClienteLogoutLocal
  obtenerEstado: () => EstadoSesionLogout
  registrarUsuario: (usuario: User | null) => void
  limpiarAlmacenLocal: () => void
  traducirError: (mensaje: string) => string
  alIniciar: () => void
  alFinalizar: () => void
}

export function crearLogoutLocal({
  cliente,
  obtenerEstado,
  registrarUsuario,
  limpiarAlmacenLocal,
  traducirError,
  alIniciar,
  alFinalizar,
}: DependenciasLogoutLocal): () => Promise<ResultadoLogout | null> {
  let enCurso = false

  return async () => {
    if (enCurso) {
      return null
    }

    enCurso = true
    alIniciar()
    const inicial = obtenerEstado()

    try {
      const { error } = await cliente.signOut({ scope: 'local' })

      if (error) {
        await recuperarSesionSiSigueVigente()
        return { ok: false, error: traducirError(error.message) }
      }

      const actual = obtenerEstado()
      if (actual.version === inicial.version) {
        registrarUsuario(null)
      }

      if (
        obtenerEstado().usuarioId === null &&
        (actual.version === inicial.version ||
          actual.usuarioId === null)
      ) {
        limpiarAlmacenLocal()
      }

      return { ok: true }
    } catch (error: unknown) {
      await recuperarSesionSiSigueVigente()
      return {
        ok: false,
        error: traducirError(
          error instanceof Error ? error.message : '',
        ),
      }
    } finally {
      enCurso = false
      alFinalizar()
    }

    async function recuperarSesionSiSigueVigente(): Promise<void> {
      const antesDeRecargar = obtenerEstado()
      if (
        antesDeRecargar.version !== inicial.version &&
        antesDeRecargar.usuarioId !== null
      ) {
        return
      }

      try {
        const resultado = await cliente.getSession()
        if (
          resultado.error ||
          obtenerEstado().version !== antesDeRecargar.version
        ) {
          return
        }

        const usuario = resultado.data.session?.user ?? null
        registrarUsuario(usuario)
        if (usuario === null) {
          limpiarAlmacenLocal()
        }
      } catch {
        // Si tampoco se puede consultar la sesión, se conserva el estado conocido.
      }
    }
  }
}

export async function obtenerUsuarioDeSesion(
  cliente: Pick<ClienteLogoutLocal, 'getSession'>,
): Promise<User | null> {
  const { data, error } = await cliente.getSession()
  if (error) {
    throw new Error(error.message)
  }
  return data.session?.user ?? null
}

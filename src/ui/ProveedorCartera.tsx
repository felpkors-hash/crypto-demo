import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { ContextoCartera } from '../data/contextoCartera'
import type { CarteraApp } from '../data/contextoCartera'
import { obtenerMarksPendientes } from '../data/liquidacionesAutomaticas'
import type { UltimosMarksEvaluados } from '../data/liquidacionesAutomaticas'
import { crearRepositorioSupabase } from '../data/repositorioSupabase'
import { supabase } from '../data/supabase'
import { useAuth } from '../data/useAuth'
import { useCartera } from '../data/useCartera'
import { usePreciosActivos } from '../data/usePreciosEnVivo'
import { useReloj } from '../data/useReloj'

export function ProveedorCartera({
  children,
}: {
  children: ReactNode
}) {
  const { spot, mark } = usePreciosActivos()
  const auth = useAuth()
  const usuarioId = auth.usuario?.id ?? null
  const versionSesion = auth.versionSesion
  const obtenerVersionSesion = auth.obtenerVersionSesion
  const repositorio = useMemo(
    () => (supabase ? crearRepositorioSupabase(supabase) : null),
    [],
  )
  const cartera = useCartera({
    repositorio,
    usuarioId,
    versionSesion,
    obtenerVersionSesion,
    remotoConfigurado: auth.configurado,
  })
  const ahora = useReloj(1000)
  const ultimosEvaluados = useRef<UltimosMarksEvaluados>({})
  const { liquidarPorMark, cargandoCartera, migracionPendiente } = cartera

  useEffect(() => {
    ultimosEvaluados.current = {}
  }, [usuarioId, versionSesion])

  useEffect(() => {
    if (cargandoCartera || migracionPendiente !== null) {
      return
    }

    const pendientes = obtenerMarksPendientes(
      mark,
      ahora,
      ultimosEvaluados.current,
    )
    const sesion = obtenerVersionSesion?.() ?? versionSesion ?? 0

    for (const pendiente of pendientes) {
      ultimosEvaluados.current[pendiente.simbolo] = pendiente.clave
      void liquidarPorMark(pendiente.simbolo, pendiente.mark, ahora).then(
        (resultado) => {
          if (
            (obtenerVersionSesion?.() ?? versionSesion ?? 0) !== sesion
          ) {
            return
          }
          if (!resultado.guardado && !resultado.conflicto) {
            if (ultimosEvaluados.current[pendiente.simbolo] === pendiente.clave) {
              delete ultimosEvaluados.current[pendiente.simbolo]
            }
          }
        },
      )
    }
  }, [
    mark,
    ahora,
    liquidarPorMark,
    cargandoCartera,
    migracionPendiente,
    obtenerVersionSesion,
    versionSesion,
  ])

  const valor = useMemo<CarteraApp>(
    () => ({ ...cartera, auth, spot, mark, ahora }),
    [cartera, auth, spot, mark, ahora],
  )

  return (
    <ContextoCartera.Provider value={valor}>
      {children}
    </ContextoCartera.Provider>
  )
}

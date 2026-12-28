import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { ContextoCartera } from '../data/contextoCartera'
import type { CarteraApp } from '../data/contextoCartera'
import { evaluarMarksPendientes } from '../data/liquidacionesAutomaticas'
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
  const cargandoAnterior = useRef(cartera.cargandoCartera)
  const { liquidarPorMark, cargandoCartera, migracionPendiente } = cartera

  useEffect(() => {
    ultimosEvaluados.current = {}
  }, [usuarioId, versionSesion])

  useEffect(() => {
    if (cargandoAnterior.current && !cargandoCartera) {
      ultimosEvaluados.current = {}
    }
    cargandoAnterior.current = cargandoCartera
  }, [cargandoCartera])

  useEffect(() => {
    if (cargandoCartera || migracionPendiente !== null) {
      return
    }

    evaluarMarksPendientes(
      mark,
      ahora,
      ultimosEvaluados.current,
      versionSesion ?? 0,
      obtenerVersionSesion ?? (() => versionSesion ?? 0),
      liquidarPorMark,
    )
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

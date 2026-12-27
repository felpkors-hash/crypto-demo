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
  const repositorio = useMemo(
    () => (supabase ? crearRepositorioSupabase(supabase) : null),
    [],
  )
  const cartera = useCartera({
    repositorio,
    usuarioId: auth.usuario?.id ?? null,
    remotoConfigurado: auth.configurado,
  })
  const ahora = useReloj(1000)
  const ultimosEvaluados = useRef<UltimosMarksEvaluados>({})
  const usuarioRef = useRef<string | null>(auth.usuario?.id ?? null)
  const { liquidarPorMark, cargandoCartera, migracionPendiente } = cartera

  useEffect(() => {
    const actual = auth.usuario?.id ?? null
    if (usuarioRef.current !== actual) {
      usuarioRef.current = actual
      ultimosEvaluados.current = {}
    }
  }, [auth.usuario?.id])

  useEffect(() => {
    if (cargandoCartera || migracionPendiente !== null) {
      return
    }

    const pendientes = obtenerMarksPendientes(
      mark,
      ahora,
      ultimosEvaluados.current,
    )

    for (const pendiente of pendientes) {
      ultimosEvaluados.current[pendiente.simbolo] = pendiente.clave
      void liquidarPorMark(pendiente.simbolo, pendiente.mark, ahora).then(
        (resultado) => {
          if (!resultado.guardado && !resultado.conflicto) {
            if (ultimosEvaluados.current[pendiente.simbolo] === pendiente.clave) {
              delete ultimosEvaluados.current[pendiente.simbolo]
            }
          }
        },
      )
    }
  }, [mark, ahora, liquidarPorMark, cargandoCartera, migracionPendiente])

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

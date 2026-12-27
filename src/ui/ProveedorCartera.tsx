import { useEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { ContextoCartera } from '../data/contextoCartera'
import type { CarteraApp } from '../data/contextoCartera'
import { obtenerMarksPendientes } from '../data/liquidacionesAutomaticas'
import type { UltimosMarksEvaluados } from '../data/liquidacionesAutomaticas'
import { useCartera } from '../data/useCartera'
import { usePreciosActivos } from '../data/usePreciosEnVivo'
import { useReloj } from '../data/useReloj'

export function ProveedorCartera({
  children,
}: {
  children: ReactNode
}) {
  const { spot, mark } = usePreciosActivos()
  const cartera = useCartera()
  const ahora = useReloj(1000)
  const ultimosEvaluados = useRef<UltimosMarksEvaluados>({})
  const { liquidarPorMark } = cartera

  useEffect(() => {
    const pendientes = obtenerMarksPendientes(
      mark,
      ahora,
      ultimosEvaluados.current,
    )

    for (const pendiente of pendientes) {
      ultimosEvaluados.current[pendiente.simbolo] = pendiente.clave
      liquidarPorMark(pendiente.simbolo, pendiente.mark, ahora)
    }
  }, [mark, ahora, liquidarPorMark])

  const valor = useMemo<CarteraApp>(
    () => ({ ...cartera, spot, mark, ahora }),
    [cartera, spot, mark, ahora],
  )

  return (
    <ContextoCartera.Provider value={valor}>
      {children}
    </ContextoCartera.Provider>
  )
}

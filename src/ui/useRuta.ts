import { useCallback, useEffect, useState } from 'react'
import { resolverRuta, rutaAUrl } from './rutas'
import type { Ruta } from './rutas'

export type OpcionesNavegacion = {
  reemplazar?: boolean
}

function leerRutaInicial(): Ruta {
  if (typeof window === 'undefined') {
    return { nombre: 'mercados' }
  }
  const resuelta = resolverRuta(
    `${window.location.pathname}${window.location.search}${window.location.hash}`,
  )
  if (resuelta.redirigirA !== undefined && window.history?.replaceState) {
    window.history.replaceState(null, '', resuelta.redirigirA)
  }
  return resuelta.ruta
}

export function useRuta(): {
  ruta: Ruta
  navegar: (siguiente: Ruta, opciones?: OpcionesNavegacion) => void
} {
  const [ruta, setRuta] = useState<Ruta>(leerRutaInicial)

  useEffect(() => {
    function alCambiarHistorial(): void {
      const resuelta = resolverRuta(
        `${window.location.pathname}${window.location.search}${window.location.hash}`,
      )
      if (resuelta.redirigirA !== undefined) {
        window.history.replaceState(null, '', resuelta.redirigirA)
      }
      setRuta(resuelta.ruta)
    }

    window.addEventListener('popstate', alCambiarHistorial)
    return () => window.removeEventListener('popstate', alCambiarHistorial)
  }, [])

  const navegar = useCallback(
    (siguiente: Ruta, opciones: OpcionesNavegacion = {}) => {
      const url = rutaAUrl(siguiente)
      if (typeof window !== 'undefined') {
        const actual = `${window.location.pathname}${window.location.search}`
        if (actual !== url || window.location.hash !== '') {
          if (opciones.reemplazar) {
            window.history.replaceState(null, '', url)
          } else {
            window.history.pushState(null, '', url)
          }
        }
        if (!opciones.reemplazar) {
          window.scrollTo?.({ top: 0, behavior: 'auto' })
        }
      }
      setRuta(siguiente)
    },
    [],
  )

  return { ruta, navegar }
}

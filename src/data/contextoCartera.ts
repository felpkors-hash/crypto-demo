import { createContext, useContext } from 'react'
import type { EstadoAuth } from './useAuth'
import type { PreciosPorActivo } from './tipos'
import type { UseCarteraResultado } from './useCartera'

export type CarteraApp = UseCarteraResultado & {
  auth: EstadoAuth
  spot: PreciosPorActivo
  mark: PreciosPorActivo
  ahora: number
}

export const ContextoCartera = createContext<CarteraApp | null>(null)

export function useCarteraApp(): CarteraApp {
  const valor = useContext(ContextoCartera)

  if (valor === null) {
    throw new Error(
      'useCarteraApp debe usarse dentro de ProveedorCartera',
    )
  }

  return valor
}

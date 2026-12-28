import { createContext, useContext } from 'react'
import type { UseCarteraResultado } from './useCartera'

export type CarteraApp = UseCarteraResultado

export const ContextoCartera = createContext<CarteraApp | null>(null)

export function useCarteraApp(): CarteraApp {
  const valor = useContext(ContextoCartera)

  if (valor === null) {
    throw new Error(
      'useCarteraApp debe usarse dentro de ProveedorCartera con una sesión activa o modo local de desarrollo',
    )
  }

  return valor
}

export function useCarteraOpcional(): CarteraApp | null {
  return useContext(ContextoCartera)
}

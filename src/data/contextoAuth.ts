import { createContext, useContext } from 'react'
import type { EstadoAuth } from './useAuth'

export const ContextoAuth = createContext<EstadoAuth | null>(null)

export function useAuthApp(): EstadoAuth {
  const valor = useContext(ContextoAuth)

  if (valor === null) {
    throw new Error('useAuthApp debe usarse dentro de ProveedorCartera')
  }

  return valor
}

export function useAuthOpcional(): EstadoAuth | null {
  return useContext(ContextoAuth)
}

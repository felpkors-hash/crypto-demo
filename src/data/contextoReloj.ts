import { createContext, useContext } from 'react'

export const ContextoReloj = createContext<number | null>(null)

export function useAhora(): number {
  const valor = useContext(ContextoReloj)

  if (valor === null) {
    throw new Error('useAhora debe usarse dentro de ProveedorCartera')
  }

  return valor
}

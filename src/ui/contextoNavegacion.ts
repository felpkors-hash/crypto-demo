import { createContext, useContext } from 'react'
import type { Ruta } from './rutas'
import type { OpcionesNavegacion } from './useRuta'

export type ValorNavegacion = {
  ruta: Ruta
  navegar: (ruta: Ruta, opciones?: OpcionesNavegacion) => void
}

export const ContextoNavegacion = createContext<ValorNavegacion | null>(null)

export function useNavegacion(): ValorNavegacion {
  const valor = useContext(ContextoNavegacion)
  if (valor === null) {
    throw new Error('useNavegacion debe usarse dentro de ContextoNavegacion')
  }
  return valor
}

export function useNavegacionOpcional(): ValorNavegacion | null {
  return useContext(ContextoNavegacion)
}

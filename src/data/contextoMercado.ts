import { createContext, useContext } from 'react'
import type { PreciosPorActivo } from './tipos'

export type MercadoApp = {
  spot: PreciosPorActivo
  mark: PreciosPorActivo
}

export const ContextoMercado = createContext<MercadoApp | null>(null)

export function useMercadoApp(): MercadoApp {
  const valor = useContext(ContextoMercado)

  if (valor === null) {
    throw new Error('useMercadoApp debe usarse dentro de ProveedorCartera')
  }

  return valor
}

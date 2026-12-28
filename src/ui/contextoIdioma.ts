import { createContext, useContext } from 'react'
import type {
  ClaveTraduccion,
  Idioma,
  ParametrosTraduccion,
} from '../i18n'
import { traducir } from '../i18n'

export type ContextoIdioma = {
  idioma: Idioma
  cambiarIdioma: (idioma: Idioma) => void
  t: (clave: ClaveTraduccion, parametros?: ParametrosTraduccion) => string
}

const contextoPredeterminado: ContextoIdioma = {
  idioma: 'es',
  cambiarIdioma: () => undefined,
  t: (clave, parametros) => traducir(clave, 'es', parametros),
}

export const ContextoIdioma = createContext(contextoPredeterminado)

export function useIdioma(): ContextoIdioma {
  return useContext(ContextoIdioma)
}

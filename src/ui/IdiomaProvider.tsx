import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { ContextoIdioma } from './contextoIdioma'
import {
  detectarIdioma,
  traducir,
} from '../i18n'
import type {
  ClaveTraduccion,
  Idioma,
  ParametrosTraduccion,
} from '../i18n'
import { establecerIdiomaFormato } from './formato'

const CLAVE_IDIOMA = 'eyesfx:idioma:v1'

function esIdioma(valor: string | null): valor is Idioma {
  return valor === 'es' || valor === 'pt-BR'
}

function detectarIdiomaInicial(): Idioma {
  try {
    const guardado = window.localStorage.getItem(CLAVE_IDIOMA)
    if (esIdioma(guardado)) {
      establecerIdiomaFormato(guardado)
      return guardado
    }
  } catch (error: unknown) {
    console.warn('No se pudo leer el idioma guardado:', error)
  }

  const idiomasNavegador =
    typeof navigator === 'undefined'
      ? []
      : navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language]
  const idioma = detectarIdioma(idiomasNavegador)
  establecerIdiomaFormato(idioma)
  return idioma
}

export function IdiomaProvider({ children }: { children: ReactNode }) {
  const [idioma, setIdioma] = useState<Idioma>(detectarIdiomaInicial)

  useEffect(() => {
    document.documentElement.lang = idioma
    document.title = traducir(
      'EyesFX · Simulación de paper trading educativo',
      idioma,
    )
  }, [idioma])

  const cambiarIdioma = useCallback((siguiente: Idioma) => {
    establecerIdiomaFormato(siguiente)
    setIdioma(siguiente)
    try {
      window.localStorage.setItem(CLAVE_IDIOMA, siguiente)
    } catch (error: unknown) {
      console.warn('No se pudo guardar la preferencia de idioma:', error)
    }
  }, [])

  const t = useCallback(
    (clave: ClaveTraduccion, parametros?: ParametrosTraduccion) =>
      traducir(clave, idioma, parametros),
    [idioma],
  )

  const contexto = useMemo(
    () => ({ idioma, cambiarIdioma, t }),
    [idioma, cambiarIdioma, t],
  )

  return (
    <ContextoIdioma.Provider value={contexto}>
      {children}
    </ContextoIdioma.Provider>
  )
}

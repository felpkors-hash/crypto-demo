export type CodigoErrorEntrada = 'VACIO' | 'AMBIGUO' | 'FORMATO_INVALIDO'
import { traducir } from '../i18n'
import type { Idioma } from '../i18n'

export type ResultadoEntrada =
  | { ok: true; valor: number }
  | { ok: false; error: CodigoErrorEntrada }

const PATRON_ENTERO = /^\d+$/
const PATRON_DECIMAL = /^\d+[.,]\d+$/
const PATRON_CARACTERES = /^[0-9.,]+$/

export function parsearNumeroDecimal(texto: string): ResultadoEntrada {
  const normalizado = texto.trim()

  if (normalizado === '') {
    return { ok: false, error: 'VACIO' }
  }

  if (!PATRON_CARACTERES.test(normalizado)) {
    return { ok: false, error: 'FORMATO_INVALIDO' }
  }

  const puntos = (normalizado.match(/\./g) ?? []).length
  const comas = (normalizado.match(/,/g) ?? []).length

  if ((puntos > 0 && comas > 0) || puntos > 1 || comas > 1) {
    return { ok: false, error: 'AMBIGUO' }
  }

  if (puntos === 1 || comas === 1) {
    if (!PATRON_DECIMAL.test(normalizado)) {
      return { ok: false, error: 'FORMATO_INVALIDO' }
    }

    const numero = Number(normalizado.replace(',', '.'))

    return Number.isFinite(numero)
      ? { ok: true, valor: numero }
      : { ok: false, error: 'FORMATO_INVALIDO' }
  }

  if (!PATRON_ENTERO.test(normalizado)) {
    return { ok: false, error: 'FORMATO_INVALIDO' }
  }

  const numero = Number(normalizado)

  return Number.isFinite(numero)
    ? { ok: true, valor: numero }
    : { ok: false, error: 'FORMATO_INVALIDO' }
}

export function mensajeErrorEntrada(
  codigo: CodigoErrorEntrada,
  idioma: Idioma = 'es',
): string {
  switch (codigo) {
    case 'VACIO':
      return traducir('Introduce un número.', idioma)
    case 'AMBIGUO':
      return traducir(
        'Formato ambiguo: no uses separadores de miles. Escribe la coma o el punto solo para decimales (por ejemplo, 1000,50 o 1000.50, no 1.000,50).',
        idioma,
      )
    case 'FORMATO_INVALIDO':
      return traducir(
        'Número no válido. Escribe solo dígitos y, si hay decimales, coma o punto (por ejemplo, 0,01 o 0.01).',
        idioma,
      )
  }
}

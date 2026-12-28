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

/**
 * Convierte un porcentaje decimal positivo o cero (ej. "0,07" o "0.14") en su
 * tasa decimal equivalente ("0.0007" / "0.0014") desplazando la coma en texto
 * para evitar ruido de punto flotante binario al dividir por 100.
 */
export function porcentajeATasaDecimal(texto: string): number | null {
  const analisis = parsearNumeroDecimal(texto)

  if (!analisis.ok) {
    return null
  }

  const normalizado = texto.trim().replace(',', '.')
  const indicePunto = normalizado.indexOf('.')
  const digitos =
    indicePunto === -1
      ? normalizado
      : `${normalizado.slice(0, indicePunto)}${normalizado.slice(indicePunto + 1)}`
  const decimalesActuales =
    indicePunto === -1 ? 0 : normalizado.length - indicePunto - 1
  const decimalesDestino = decimalesActuales + 2
  const digitosRellenados = digitos.padStart(decimalesDestino + 1, '0')
  const posicionPunto = digitosRellenados.length - decimalesDestino
  const tasa = Number(
    `${digitosRellenados.slice(0, posicionPunto)}.${digitosRellenados.slice(posicionPunto)}`,
  )

  return Number.isFinite(tasa) ? tasa : null
}

/**
 * Expande notación científica simple (ej. 1e-7 -> "0.0000001") para que un
 * número cargado en un input de texto siga siendo aceptado por el parser.
 */
export function formatearNumeroEditable(valor: number): string {
  const texto = String(valor)
  const coincidencia = /^(-?)(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/.exec(texto)

  if (!coincidencia) {
    return texto
  }

  const [, signo, enteros, decimales = '', exponenteTexto] = coincidencia
  const exponente = Number(exponenteTexto)
  const digitos = `${enteros}${decimales}`
  const posicionPunto = enteros.length + exponente

  if (posicionPunto <= 0) {
    return `${signo}0.${'0'.repeat(-posicionPunto)}${digitos}`
  }

  if (posicionPunto >= digitos.length) {
    return `${signo}${digitos}${'0'.repeat(posicionPunto - digitos.length)}`
  }

  return `${signo}${digitos.slice(0, posicionPunto)}.${digitos.slice(posicionPunto)}`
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

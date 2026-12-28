import type { EstadoConexion } from '../data/tipos'
import { traducir } from '../i18n'
import type { Idioma } from '../i18n'

let localeActual = 'es-ES'
const formateadoresCantidadActivo = new Map<string, Intl.NumberFormat>()

export function establecerIdiomaFormato(idioma: Idioma): void {
  localeActual = idioma === 'pt-BR' ? 'pt-BR' : 'es-ES'
}

export function formatearPrecio(precio: number): string {
  return new Intl.NumberFormat(localeActual, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(precio)
}

export function formatearUsdt(valor: number): string {
  return new Intl.NumberFormat(localeActual, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor)
}

export function formatearCantidadBtc(cantidad: number): string {
  return new Intl.NumberFormat(localeActual, {
    minimumFractionDigits: 8,
    maximumFractionDigits: 8,
  }).format(cantidad)
}

export function formatearCantidadActivo(
  cantidad: number,
  decimales: number,
): string {
  const clave = `${localeActual}:${decimales}`
  let formateador = formateadoresCantidadActivo.get(clave)

  if (!formateador) {
    formateador = new Intl.NumberFormat(localeActual, {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales,
    })
    formateadoresCantidadActivo.set(clave, formateador)
  }

  return formateador.format(cantidad)
}

export function formatearGanancia(valor: number): string {
  return new Intl.NumberFormat(localeActual, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    signDisplay: 'exceptZero',
  }).format(valor)
}

export function formatearPorcentaje(
  valor: number,
  decimales = 2,
): string {
  return formatearNumero(valor, decimales)
}

export function formatearNumero(
  valor: number,
  decimales = 0,
): string {
  return new Intl.NumberFormat(localeActual, {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  }).format(valor)
}

export function formatearUsdtEntrada(valor: number): string {
  return new Intl.NumberFormat(localeActual, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  }).format(valor)
}

export function formatearBtcEntrada(valor: number): string {
  return new Intl.NumberFormat(localeActual, {
    minimumFractionDigits: 8,
    maximumFractionDigits: 8,
    useGrouping: false,
  }).format(valor)
}

export function formatearHora(timestamp: number): string {
  return new Intl.DateTimeFormat(localeActual, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(new Date(timestamp))
}

export function formatearFechaHora(timestamp: number): string {
  return new Intl.DateTimeFormat(localeActual, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(timestamp))
}

export function formatearFecha(fecha: string): string {
  const date = new Date(`${fecha}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime())) {
    return fecha
  }

  return new Intl.DateTimeFormat(localeActual, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function etiquetaEstado(
  estado: EstadoConexion,
  intentosReconexion: number,
  idioma: Idioma = 'es',
): string {
  switch (estado) {
    case 'conectado':
      return traducir('Conectado', idioma)
    case 'conectando':
      return traducir('Conectando…', idioma)
    case 'reconectando':
      return intentosReconexion > 0
        ? traducir('Reconectando (intento {intento})…', idioma, {
            intento: intentosReconexion,
          })
        : traducir('Reconectando…', idioma)
    case 'desconectado':
      return traducir('Desconectado', idioma)
  }
}

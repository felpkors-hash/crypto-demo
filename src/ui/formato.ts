import type { EstadoConexion } from '../data/tipos'

const formateadorPrecio = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const formateadorUsdt = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const formateadorCantidadBtc = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 8,
  maximumFractionDigits: 8,
})

const formateadorGanancia = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
})

const formateadorUsdtEntrada = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: false,
})

const formateadorBtcEntrada = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 8,
  maximumFractionDigits: 8,
  useGrouping: false,
})

const formateadorHora = new Intl.DateTimeFormat('es-ES', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

const formateadorFechaHora = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const formateadoresCantidadActivo = new Map<number, Intl.NumberFormat>()

export function formatearPrecio(precio: number): string {
  return formateadorPrecio.format(precio)
}

export function formatearUsdt(valor: number): string {
  return formateadorUsdt.format(valor)
}

export function formatearCantidadBtc(cantidad: number): string {
  return formateadorCantidadBtc.format(cantidad)
}

export function formatearCantidadActivo(
  cantidad: number,
  decimales: number,
): string {
  let formateador = formateadoresCantidadActivo.get(decimales)

  if (!formateador) {
    formateador = new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales,
    })
    formateadoresCantidadActivo.set(decimales, formateador)
  }

  return formateador.format(cantidad)
}

export function formatearGanancia(valor: number): string {
  return formateadorGanancia.format(valor)
}

export function formatearUsdtEntrada(valor: number): string {
  return formateadorUsdtEntrada.format(valor)
}

export function formatearBtcEntrada(valor: number): string {
  return formateadorBtcEntrada.format(valor)
}

export function formatearHora(timestamp: number): string {
  return formateadorHora.format(new Date(timestamp))
}

export function formatearFechaHora(timestamp: number): string {
  return formateadorFechaHora.format(new Date(timestamp))
}

export function etiquetaEstado(
  estado: EstadoConexion,
  intentosReconexion: number,
): string {
  switch (estado) {
    case 'conectado':
      return 'Conectado'
    case 'conectando':
      return 'Conectando…'
    case 'reconectando':
      return intentosReconexion > 0
        ? `Reconectando (intento ${intentosReconexion})…`
        : 'Reconectando…'
    case 'desconectado':
      return 'Desconectado'
  }
}

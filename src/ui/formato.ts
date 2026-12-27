import type { EstadoConexion } from '../data/tipos'

const formateadorPrecio = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const formateadorHora = new Intl.DateTimeFormat('es-ES', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
})

export function formatearPrecio(precio: number): string {
  return formateadorPrecio.format(precio)
}

export function formatearHora(timestamp: number): string {
  return formateadorHora.format(new Date(timestamp))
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

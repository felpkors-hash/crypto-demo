import type { SimboloActivo } from './activos'

export type EstadoConexion =
  | 'conectando'
  | 'conectado'
  | 'reconectando'
  | 'desconectado'

export type IntervaloVela = '1m' | '15m' | '1h' | '1d'

export type Vela = {
  time: number
  open: number
  high: number
  low: number
  close: number
}

export type PrecioEnVivo = {
  precio: number | null
  cambio24h?: number | null
  actualizadoEn: number | null
  estado: EstadoConexion
  intentosReconexion: number
}

export type PreciosPorActivo = Record<SimboloActivo, PrecioEnVivo>

export type PreciosMercado = {
  spot: Readonly<Partial<Record<string, PrecioEnVivo>>>
  mark: Readonly<Partial<Record<string, PrecioEnVivo>>>
}

export type EstadoCargaVelas = 'cargando' | 'listo' | 'error'

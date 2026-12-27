import type { PrecioEnVivo } from './tipos'

export const UMBRAL_PRECIO_DESACTUALIZADO_MS = 10_000

export type BloqueoOperacion =
  | 'sin-conexion'
  | 'sin-precio'
  | 'precio-desactualizado'

export function estaPrecioDesactualizado(
  actualizadoEn: number,
  ahora: number,
  umbralMs: number = UMBRAL_PRECIO_DESACTUALIZADO_MS,
): boolean {
  return ahora - actualizadoEn > umbralMs
}

export function obtenerBloqueoOperacion(
  precio: PrecioEnVivo,
  ahora: number,
): BloqueoOperacion | null {
  if (precio.estado !== 'conectado') {
    return 'sin-conexion'
  }

  if (precio.precio === null || precio.actualizadoEn === null) {
    return 'sin-precio'
  }

  if (estaPrecioDesactualizado(precio.actualizadoEn, ahora)) {
    return 'precio-desactualizado'
  }

  return null
}

export const UMBRAL_PRECIO_DESACTUALIZADO_MS = 10_000

export function estaPrecioDesactualizado(
  actualizadoEn: number,
  ahora: number,
  umbralMs: number = UMBRAL_PRECIO_DESACTUALIZADO_MS,
): boolean {
  return ahora - actualizadoEn > umbralMs
}

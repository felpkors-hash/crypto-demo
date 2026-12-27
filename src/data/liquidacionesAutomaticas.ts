import { SIMBOLOS_ACTIVOS } from './activos'
import type { SimboloActivo } from './activos'
import { obtenerBloqueoOperacion } from './precios'
import type { PrecioEnVivo, PreciosPorActivo } from './tipos'

export type UltimosMarksEvaluados = Partial<Record<SimboloActivo, string>>

export type MarkPendiente = {
  simbolo: SimboloActivo
  mark: PrecioEnVivo
  clave: string
}

export function olvidarMarkEvaluado(
  ultimosEvaluados: UltimosMarksEvaluados,
  simbolo: SimboloActivo,
  clave: string,
): boolean {
  if (ultimosEvaluados[simbolo] !== clave) {
    return false
  }

  delete ultimosEvaluados[simbolo]
  return true
}

export function claveMark(precio: PrecioEnVivo): string | null {
  if (precio.precio === null || precio.actualizadoEn === null) {
    return null
  }

  return `${precio.actualizadoEn}:${precio.precio}`
}

export function obtenerMarksPendientes(
  preciosMark: PreciosPorActivo,
  ahora: number,
  ultimosEvaluados: UltimosMarksEvaluados,
): MarkPendiente[] {
  const pendientes: MarkPendiente[] = []

  for (const simbolo of SIMBOLOS_ACTIVOS) {
    const mark = preciosMark[simbolo]
    const clave = claveMark(mark)

    if (clave === null || ultimosEvaluados[simbolo] === clave) {
      continue
    }

    if (obtenerBloqueoOperacion(mark, ahora) !== null) {
      continue
    }

    pendientes.push({ simbolo, mark, clave })
  }

  return pendientes
}

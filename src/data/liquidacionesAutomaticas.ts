import { SIMBOLOS_ACTIVOS } from './activos'
import type { SimboloActivo } from './activos'
import { obtenerBloqueoOperacion } from './precios'
import type { PrecioEnVivo, PreciosPorActivo } from './tipos'

export type EstadoEvaluacionMark =
  | 'procesando'
  | 'procesada'
  | 'pendiente'
  | 'conflicto'
  | 'error'

export type UltimosMarksEvaluados = Partial<
  Record<SimboloActivo, { clave: string; estado: EstadoEvaluacionMark }>
>

export type MarkPendiente = {
  simbolo: SimboloActivo
  mark: PrecioEnVivo
  clave: string
}

export type ResultadoEvaluacionMark = {
  estado: Exclude<EstadoEvaluacionMark, 'procesando'>
}

export function evaluarMarksPendientes(
  preciosMark: PreciosPorActivo,
  ahora: number,
  ultimosEvaluados: UltimosMarksEvaluados,
  versionSesion: number,
  obtenerVersionSesion: () => number,
  liquidar: (
    simbolo: SimboloActivo,
    mark: PrecioEnVivo,
    ahora: number,
  ) => Promise<ResultadoEvaluacionMark>,
  bloqueadoPorCatchUp = false,
): number {
  if (bloqueadoPorCatchUp) {
    return 0
  }

  const pendientes = obtenerMarksPendientes(
    preciosMark,
    ahora,
    ultimosEvaluados,
  )

  for (const pendiente of pendientes) {
    ultimosEvaluados[pendiente.simbolo] = {
      clave: pendiente.clave,
      estado: 'procesando',
    }
    void liquidar(pendiente.simbolo, pendiente.mark, ahora)
      .then((resultado) => {
        if (obtenerVersionSesion() !== versionSesion) {
          return
        }
        const ultimo = ultimosEvaluados[pendiente.simbolo]
        if (ultimo?.clave !== pendiente.clave) {
          return
        }
        if (resultado.estado === 'conflicto') {
          // Un conflicto remoto significa que la carga desde la nube está en
          // vuelo o acaba de aplicarse. Se borra la marca para que, al llegar
          // el siguiente mark (incluso el mismo), se reevalúe contra el estado
          // recién sincronizado en lugar de quedarse bloqueada hasta un precio
          // nuevo.
          delete ultimosEvaluados[pendiente.simbolo]
          return
        }
        ultimo.estado = resultado.estado
      })
      .catch((error: unknown) => {
        if (obtenerVersionSesion() !== versionSesion) {
          return
        }
        const ultimo = ultimosEvaluados[pendiente.simbolo]
        if (ultimo?.clave === pendiente.clave) {
          ultimo.estado = 'error'
        }
        console.error(
          `No se pudo procesar la liquidación de ${pendiente.simbolo}:`,
          error,
        )
      })
  }

  return pendientes.length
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
    // Si no hay precio para este activo, saltarlo
    if (mark === undefined) {
      continue
    }
    const clave = claveMark(mark)

    if (
      clave === null ||
      ultimosEvaluados[simbolo]?.clave === clave
    ) {
      continue
    }

    if (obtenerBloqueoOperacion(mark, ahora) !== null) {
      continue
    }

    pendientes.push({ simbolo, mark, clave })
  }

  return pendientes
}

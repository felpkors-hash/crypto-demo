import type { Lado } from '../engine'
import type {
  CodigoErrorUnificada,
  OperacionLiquidacion,
} from '../data/carteraUnificada'
import type { BloqueoOperacion } from '../data/precios'
import type {
  CodigoErrorAccion,
  ErrorPersistenciaCartera,
} from '../data/useCartera'
import type { ErrorDatosSeguimiento } from '../data/portafolioSeguimiento'
import { formatearUsdt } from './formato'
import { traducir } from '../i18n'
import type { ClaveTraduccion, Idioma } from '../i18n'

export type MercadoBloqueo = 'spot' | 'mark'

export function claseValor(valor: number): string {
  if (valor > 0) {
    return 'valor--positiva'
  }

  if (valor < 0) {
    return 'valor--negativa'
  }

  return ''
}

export function etiquetaLado(lado: Lado): string {
  return lado === 'long' ? 'Long' : 'Short'
}

export function textoBloqueo(
  bloqueo: BloqueoOperacion,
  mercado: MercadoBloqueo,
  idioma: Idioma = 'es',
): string {
  switch (bloqueo) {
    case 'sin-conexion':
      return traducir(
        mercado === 'spot'
          ? 'Sin conexión con el precio spot. Las operaciones están desactivadas.'
          : 'Sin conexión con el mark price. Las operaciones están desactivadas.',
        idioma,
      )
    case 'sin-precio':
      return traducir(
        mercado === 'spot'
          ? 'Esperando el precio spot para permitir operaciones.'
          : 'Esperando el mark price para permitir operaciones.',
        idioma,
      )
    case 'precio-desactualizado':
      return traducir(
        mercado === 'spot'
          ? 'El precio spot lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.'
          : 'El mark price lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.',
        idioma,
      )
  }
}

export function esErrorPersistencia(
  codigo: string,
): codigo is ErrorPersistenciaCartera {
  return (
    codigo === 'ERROR_GUARDADO' ||
    codigo === 'CONFLICTO_VERSION' ||
    codigo === 'SIN_SESION' ||
    codigo === 'CARGANDO_CARTERA' ||
    codigo === 'RESULTADO_INCIERTO'
  )
}

export function mensajeErrorPersistencia(
  codigo: ErrorPersistenciaCartera,
  idioma: Idioma = 'es',
): string {
  switch (codigo) {
    case 'CONFLICTO_VERSION':
      return traducir(
        'Tu cartera cambió en otro dispositivo. Ya la actualizamos; revisa antes de repetir la operación.',
        idioma,
      )
    case 'ERROR_GUARDADO':
      return traducir(
        'No se pudo guardar la operación. Revisa tu conexión e inténtalo de nuevo.',
        idioma,
      )
    case 'SIN_SESION':
      return traducir('Inicia sesión para operar.', idioma)
    case 'CARGANDO_CARTERA':
      return traducir('Espera un momento mientras se carga tu cartera.', idioma)
    case 'RESULTADO_INCIERTO':
      return traducir(
        'El resultado es incierto. Recarga la cartera antes de volver a operar.',
        idioma,
      )
  }
}

export function mensajeErrorApalancado(
  codigo: CodigoErrorAccion<CodigoErrorUnificada>,
  idioma: Idioma = 'es',
): string {
  if (esErrorPersistencia(codigo)) {
    return mensajeErrorPersistencia(codigo, idioma)
  }

  switch (codigo) {
    case 'SALDO_INSUFICIENTE':
      return traducir(
        'Saldo insuficiente para cubrir el margen y la comisión de apertura.',
        idioma,
      )
    case 'MARGEN_INVALIDO':
      return traducir('El margen debe ser mayor que 0 USDT.', idioma)
    case 'PRECIO_INVALIDO':
      return traducir('El precio de mercado no es válido.', idioma)
    case 'LEVERAGE_INVALIDO':
      return traducir('El apalancamiento debe estar entre 1 y 100.', idioma)
    case 'FRACCION_INVALIDA':
      return traducir('El porcentaje de cierre parcial no es válido.', idioma)
    case 'POSICION_DEBE_LIQUIDARSE':
      return traducir('La posición debe liquidarse.', idioma)
    case 'POSICION_NO_ENCONTRADA':
      return traducir('La posición ya no está abierta.', idioma)
    case 'POSICION_DUPLICADA':
      return traducir('Ya existe una posición con ese identificador.', idioma)
  }
}

export function explicarLiquidacion(
  operacion: OperacionLiquidacion,
  idioma: Idioma = 'es',
): string {
  const lado = etiquetaLado(operacion.posicion.lado)
  const margen = formatearUsdt(operacion.posicion.margin)
  const comision = formatearUsdt(operacion.posicion.openFee)
  const mark = formatearUsdt(operacion.precioMark)
  const liquidacion = formatearUsdt(operacion.precioLiquidacion)

  if (operacion.origen === 'automatica') {
    return traducir(
      'Liquidación automática de la posición {lado}: el mark price ({mark} USDT) alcanzó el precio de liquidación ({liquidacion} USDT). Se perdió el margen aislado de {margen} USDT y la comisión de apertura de {comision} USDT.',
      idioma,
      {
        lado: `${lado} ${operacion.posicion.leverage}x`,
        mark,
        liquidacion,
        margen,
        comision,
      },
    )
  }

  return traducir(
    'Liquidación al intentar cerrar la posición {lado}: el mark price ({mark} USDT) ya estaba en zona de liquidación (precio de liquidación: {liquidacion} USDT). Se perdió el margen aislado de {margen} USDT y la comisión de apertura de {comision} USDT.',
    idioma,
    {
      lado: `${lado} ${operacion.posicion.leverage}x`,
      mark,
      liquidacion,
      margen,
      comision,
    },
  )
}

const CLAVES_ERROR_SEGUIMIENTO: Record<ErrorDatosSeguimiento, ClaveTraduccion> =
  {
    NO_AUTENTICADO: 'Inicia sesión para guardar datos de seguimiento.',
    NO_AUTORIZADO: 'No tienes permiso para acceder a estos datos.',
    ESQUEMA_NO_DISPONIBLE:
      'Las tablas de seguimiento aún no están disponibles en Supabase.',
    DATOS_INVALIDOS: 'Los datos recibidos no tienen un formato válido.',
    ERROR_RED: 'No se pudo conectar con Supabase. Inténtalo de nuevo.',
    ERROR_DESCONOCIDO: 'No se pudieron sincronizar los datos de seguimiento.',
  }

export function claveErrorSeguimiento(
  error: ErrorDatosSeguimiento | null,
): ClaveTraduccion | null {
  return error === null ? null : CLAVES_ERROR_SEGUIMIENTO[error]
}

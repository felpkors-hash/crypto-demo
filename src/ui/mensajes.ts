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
import { formatearUsdt } from './formato'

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
): string {
  const nombre = mercado === 'spot' ? 'precio spot' : 'mark price'

  switch (bloqueo) {
    case 'sin-conexion':
      return `Sin conexión con el ${nombre}. Las operaciones están desactivadas.`
    case 'sin-precio':
      return `Esperando el ${nombre} para permitir operaciones.`
    case 'precio-desactualizado':
      return `El ${nombre} lleva más de 10 segundos sin actualizarse. Las operaciones están desactivadas.`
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
): string {
  switch (codigo) {
    case 'CONFLICTO_VERSION':
      return 'Tu cartera cambió en otro dispositivo. Ya la actualizamos; revisa antes de repetir la operación.'
    case 'ERROR_GUARDADO':
      return 'No se pudo guardar la operación. Revisa tu conexión e inténtalo de nuevo.'
    case 'SIN_SESION':
      return 'Inicia sesión para guardar esta operación.'
    case 'CARGANDO_CARTERA':
      return 'Espera un momento mientras se carga tu cartera.'
    case 'RESULTADO_INCIERTO':
      return 'El resultado es incierto. Recarga la cartera antes de volver a operar.'
  }
}

export function mensajeErrorApalancado(
  codigo: CodigoErrorAccion<CodigoErrorUnificada>,
): string {
  if (esErrorPersistencia(codigo)) {
    return mensajeErrorPersistencia(codigo)
  }

  switch (codigo) {
    case 'SALDO_INSUFICIENTE':
      return 'Saldo insuficiente para cubrir el margen y la comisión de apertura.'
    case 'MARGEN_INVALIDO':
      return 'El margen debe ser mayor que 0 USDT.'
    case 'PRECIO_INVALIDO':
      return 'El precio de mercado no es válido.'
    case 'LEVERAGE_INVALIDO':
      return 'El apalancamiento debe estar entre 1 y 100.'
    case 'FRACCION_INVALIDA':
      return 'El porcentaje de cierre parcial no es válido.'
    case 'POSICION_DEBE_LIQUIDARSE':
      return 'La posición debe liquidarse.'
    case 'POSICION_NO_ENCONTRADA':
      return 'La posición ya no está abierta.'
    case 'POSICION_DUPLICADA':
      return 'Ya existe una posición con ese identificador.'
  }
}

export function explicarLiquidacion(
  operacion: OperacionLiquidacion,
): string {
  const lado = etiquetaLado(operacion.posicion.lado)
  const margen = formatearUsdt(operacion.posicion.margin)
  const comision = formatearUsdt(operacion.posicion.openFee)
  const mark = formatearUsdt(operacion.precioMark)
  const liquidacion = formatearUsdt(operacion.precioLiquidacion)

  if (operacion.origen === 'automatica') {
    return `Liquidación automática de la posición ${lado} ${operacion.posicion.leverage}x: el mark price (${mark} USDT) alcanzó el precio de liquidación (${liquidacion} USDT). Se perdió el margen aislado de ${margen} USDT y la comisión de apertura de ${comision} USDT.`
  }

  return `Liquidación al intentar cerrar la posición ${lado} ${operacion.posicion.leverage}x: el mark price (${mark} USDT) ya estaba en zona de liquidación (precio de liquidación: ${liquidacion} USDT). Se perdió el margen aislado de ${margen} USDT y la comisión de apertura de ${comision} USDT.`
}

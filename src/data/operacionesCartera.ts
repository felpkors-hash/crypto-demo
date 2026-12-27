import { SIMBOLO } from './activos'
import type { CodigoActivo } from './activos'
import { TARIFA_TAKER, comprarActivo, venderActivo } from '../engine'
import type {
  Cartera,
  ResultadoCartera,
  ResultadoCompra,
  ResultadoVenta,
} from '../engine'

export type UnidadImporte = 'USDT' | CodigoActivo

function esPositivoFinito(valor: number): boolean {
  return Number.isFinite(valor) && valor > 0
}

function anteriorRepresentable(valor: number): number {
  if (!esPositivoFinito(valor)) {
    return 0
  }

  const buffer = new ArrayBuffer(8)
  const vista = new DataView(buffer)
  vista.setFloat64(0, valor)
  vista.setBigUint64(0, vista.getBigUint64(0) - 1n)

  return vista.getFloat64(0)
}

export function obtenerMontoMaximoCompra(saldo: number): number {
  if (!esPositivoFinito(saldo)) {
    return 0
  }

  let monto = saldo / (1 + TARIFA_TAKER)

  for (let intentos = 0; intentos < 128; intentos++) {
    if (!esPositivoFinito(monto)) {
      return 0
    }

    const comision = monto * TARIFA_TAKER

    if (monto + comision <= saldo) {
      return monto
    }

    monto = anteriorRepresentable(monto)
  }

  return 0
}

export function obtenerValorMaximoCompra(
  saldo: number,
  precio: number | null,
  unidad: UnidadImporte,
  simbolo: string = SIMBOLO,
): number {
  const monto = obtenerMontoMaximoCompra(saldo)

  if (monto <= 0) {
    return 0
  }

  if (unidad === 'USDT') {
    return monto
  }

  if (precio === null || !esPositivoFinito(precio)) {
    return 0
  }

  const cartera: Cartera = { saldo, activos: [] }
  let cantidad = monto / precio

  for (let intentos = 0; intentos < 256; intentos++) {
    if (!esPositivoFinito(cantidad)) {
      return 0
    }

    const montoCalculado = cantidad * precio

    if (
      esPositivoFinito(montoCalculado) &&
      comprarActivo(cartera, simbolo, montoCalculado, precio, 0).ok
    ) {
      return cantidad
    }

    cantidad = anteriorRepresentable(cantidad)
  }

  return 0
}

export function convertirImporte(
  valor: number,
  unidadOrigen: UnidadImporte,
  unidadDestino: UnidadImporte,
  precio: number,
): number | null {
  if (!esPositivoFinito(valor)) {
    return null
  }

  if (unidadOrigen === unidadDestino) {
    return valor
  }

  if (!esPositivoFinito(precio)) {
    return null
  }

  const convertido =
    unidadOrigen === 'USDT' ? valor / precio : valor * precio

  return esPositivoFinito(convertido) ? convertido : null
}

export function previsualizarCompra(
  cartera: Cartera,
  unidad: UnidadImporte,
  valor: number,
  precio: number,
  timestamp: number,
  simbolo: string = SIMBOLO,
): ResultadoCartera<ResultadoCompra> {
  if (!esPositivoFinito(valor)) {
    return { ok: false, error: 'MONTO_INVALIDO' }
  }

  if (!esPositivoFinito(precio)) {
    return { ok: false, error: 'PRECIO_INVALIDO' }
  }

  const monto = unidad === 'USDT' ? valor : valor * precio

  return comprarActivo(cartera, simbolo, monto, precio, timestamp)
}

export function previsualizarVenta(
  cartera: Cartera,
  unidad: UnidadImporte,
  valor: number,
  precio: number,
  timestamp: number,
  simbolo: string = SIMBOLO,
): ResultadoCartera<ResultadoVenta> {
  if (!esPositivoFinito(valor)) {
    return { ok: false, error: 'CANTIDAD_INVALIDA' }
  }

  if (!esPositivoFinito(precio)) {
    return { ok: false, error: 'PRECIO_INVALIDO' }
  }

  const cantidad = unidad !== 'USDT' ? valor : valor / precio

  return venderActivo(cartera, simbolo, cantidad, precio, timestamp)
}

export function previsualizarVentaTodo(
  cartera: Cartera,
  precio: number,
  timestamp: number,
  simbolo: string = SIMBOLO,
): ResultadoCartera<ResultadoVenta> {
  if (!esPositivoFinito(precio)) {
    return { ok: false, error: 'PRECIO_INVALIDO' }
  }

  const activo = cartera.activos.find(
    (item) => item.simbolo === simbolo,
  )

  if (!activo) {
    return { ok: false, error: 'ACTIVO_INSUFICIENTE' }
  }

  return venderActivo(cartera, simbolo, activo.cantidad, precio, timestamp)
}

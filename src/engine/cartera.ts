import type {
  Activo,
  ActivoValorado,
  Cartera,
  ResultadoCartera,
  ResultadoCompra,
  ResultadoVenta,
  ValorCartera,
} from './cartera-tipos'

import { CONFIG_POR_DEFECTO } from './motor'

export const TARIFA_TAKER = CONFIG_POR_DEFECTO.takerFeeRate

function esPositivoFinito(valor: number): boolean {
  return Number.isFinite(valor) && valor > 0
}

function clonarActivos(activos: Activo[]): Activo[] {
  return activos.map((activo) => ({ ...activo }))
}

function toleranciaCantidad(cantidadDisponible: number): number {
  return Number.EPSILON * Math.max(1, Math.abs(cantidadDisponible)) * 16
}

export function comprarActivo(
  cartera: Cartera,
  simbolo: string,
  monto: number,
  precio: number,
  timestamp: number,
): ResultadoCartera<ResultadoCompra> {
  if (!esPositivoFinito(monto)) {
    return { ok: false, error: 'MONTO_INVALIDO' }
  }

  if (!esPositivoFinito(precio)) {
    return { ok: false, error: 'PRECIO_INVALIDO' }
  }

  if (!Number.isFinite(cartera.saldo) || cartera.saldo < 0) {
    return { ok: false, error: 'SALDO_INSUFICIENTE' }
  }

  const comision = monto * TARIFA_TAKER
  const totalPagado = monto + comision

  if (cartera.saldo < totalPagado) {
    return { ok: false, error: 'SALDO_INSUFICIENTE' }
  }

  const cantidad = monto / precio
  const activos = clonarActivos(cartera.activos)
  const indice = activos.findIndex((activo) => activo.simbolo === simbolo)

  if (indice === -1) {
    activos.push({ simbolo, cantidad, costoTotal: totalPagado })
  } else {
    const existente = activos[indice]
    activos[indice] = {
      ...existente,
      cantidad: existente.cantidad + cantidad,
      costoTotal: existente.costoTotal + totalPagado,
    }
  }

  return {
    ok: true,
    valor: {
      cartera: {
        saldo: cartera.saldo - totalPagado,
        activos,
      },
      simbolo,
      cantidad,
      precio,
      monto,
      comision,
      totalPagado,
      timestamp,
    },
  }
}

export function venderActivo(
  cartera: Cartera,
  simbolo: string,
  cantidad: number,
  precio: number,
  timestamp: number,
): ResultadoCartera<ResultadoVenta> {
  if (!esPositivoFinito(cantidad)) {
    return { ok: false, error: 'CANTIDAD_INVALIDA' }
  }

  if (!esPositivoFinito(precio)) {
    return { ok: false, error: 'PRECIO_INVALIDO' }
  }

  const indice = cartera.activos.findIndex(
    (activo) => activo.simbolo === simbolo,
  )

  if (indice === -1) {
    return { ok: false, error: 'ACTIVO_INSUFICIENTE' }
  }

  const activo = cartera.activos[indice]
  const tolerancia = toleranciaCantidad(activo.cantidad)

  if (cantidad > activo.cantidad + tolerancia) {
    return { ok: false, error: 'ACTIVO_INSUFICIENTE' }
  }

  const ventaTotal =
    Math.abs(activo.cantidad - cantidad) <= tolerancia ||
    cantidad > activo.cantidad
  const cantidadVendida = ventaTotal ? activo.cantidad : cantidad
  const importeBruto = cantidadVendida * precio
  const comision = importeBruto * TARIFA_TAKER
  const importeNeto = importeBruto - comision
  const costoVendido = ventaTotal
    ? activo.costoTotal
    : activo.costoTotal * (cantidadVendida / activo.cantidad)
  const gananciaRealizada = importeNeto - costoVendido

  const activos = cartera.activos
    .map((item, i) => {
      if (i !== indice) {
        return { ...item }
      }

      if (ventaTotal) {
        return null
      }

      return {
        ...item,
        cantidad: item.cantidad - cantidadVendida,
        costoTotal: item.costoTotal - costoVendido,
      }
    })
    .filter((item): item is Activo => item !== null)

  return {
    ok: true,
    valor: {
      cartera: {
        saldo: cartera.saldo + importeNeto,
        activos,
      },
      simbolo,
      cantidad: cantidadVendida,
      precio,
      importeBruto,
      comision,
      importeNeto,
      costoVendido,
      gananciaRealizada,
      timestamp,
    },
  }
}

export function valorCartera(
  cartera: Cartera,
  precios: Record<string, number>,
): ResultadoCartera<ValorCartera> {
  const activos: ActivoValorado[] = []
  let valorActivos = 0
  let gananciaNoRealizadaTotal = 0

  for (const activo of cartera.activos) {
    const precioActual = precios[activo.simbolo]

    if (!esPositivoFinito(precioActual)) {
      return { ok: false, error: 'PRECIO_INVALIDO' }
    }

    const valorMercado = activo.cantidad * precioActual
    const gananciaNoRealizada = valorMercado - activo.costoTotal
    valorActivos += valorMercado
    gananciaNoRealizadaTotal += gananciaNoRealizada
    activos.push({
      simbolo: activo.simbolo,
      cantidad: activo.cantidad,
      precioActual,
      valorMercado,
      costoTotal: activo.costoTotal,
      gananciaNoRealizada,
    })
  }

  return {
    ok: true,
    valor: {
      saldo: cartera.saldo,
      valorActivos,
      valorTotal: cartera.saldo + valorActivos,
      gananciaNoRealizadaTotal,
      activos,
    },
  }
}

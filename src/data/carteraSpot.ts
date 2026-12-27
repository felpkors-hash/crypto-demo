import type { Cartera, ResultadoCompra, ResultadoVenta } from '../engine'

export const SALDO_INICIAL_USDT = 10_000

export type OperacionCompra = {
  id?: string
  tipo: 'compra'
  simbolo: string
  timestamp: number
  precio: number
  monto: number
  cantidad: number
  comision: number
  totalPagado: number
}

export type OperacionVenta = {
  id?: string
  tipo: 'venta'
  simbolo: string
  timestamp: number
  precio: number
  cantidad: number
  importeBruto: number
  comision: number
  importeNeto: number
  gananciaRealizada: number
}

export type Operacion = OperacionCompra | OperacionVenta

export type EstadoCarteraSpot = {
  cartera: Cartera
  operaciones: Operacion[]
}

export function crearEstadoInicial(): EstadoCarteraSpot {
  return {
    cartera: {
      saldo: SALDO_INICIAL_USDT,
      activos: [],
    },
    operaciones: [],
  }
}

export function crearOperacionCompra(
  resultado: ResultadoCompra,
): OperacionCompra {
  return {
    tipo: 'compra',
    simbolo: resultado.simbolo,
    timestamp: resultado.timestamp,
    precio: resultado.precio,
    monto: resultado.monto,
    cantidad: resultado.cantidad,
    comision: resultado.comision,
    totalPagado: resultado.totalPagado,
  }
}

export function crearOperacionVenta(resultado: ResultadoVenta): OperacionVenta {
  return {
    tipo: 'venta',
    simbolo: resultado.simbolo,
    timestamp: resultado.timestamp,
    precio: resultado.precio,
    cantidad: resultado.cantidad,
    importeBruto: resultado.importeBruto,
    comision: resultado.comision,
    importeNeto: resultado.importeNeto,
    gananciaRealizada: resultado.gananciaRealizada,
  }
}

export function aplicarResultadoCompra(
  estado: EstadoCarteraSpot,
  resultado: ResultadoCompra,
): EstadoCarteraSpot {
  return {
    cartera: {
      saldo: resultado.cartera.saldo,
      activos: resultado.cartera.activos.map((activo) => ({ ...activo })),
    },
    operaciones: [...estado.operaciones, crearOperacionCompra(resultado)],
  }
}

export function aplicarResultadoVenta(
  estado: EstadoCarteraSpot,
  resultado: ResultadoVenta,
): EstadoCarteraSpot {
  return {
    cartera: {
      saldo: resultado.cartera.saldo,
      activos: resultado.cartera.activos.map((activo) => ({ ...activo })),
    },
    operaciones: [...estado.operaciones, crearOperacionVenta(resultado)],
  }
}

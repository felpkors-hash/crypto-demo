import type { Activo, Cartera } from '../engine'
import { crearEstadoInicial } from './carteraSpot'
import type {
  EstadoCarteraSpot,
  Operacion,
  OperacionCompra,
  OperacionVenta,
} from './carteraSpot'

export const CLAVE_ALMACEN_CARTERA = 'crypto-demo:cartera-spot:v1'

const VERSION_CARTERA = 1

type CarteraGuardada = {
  version: number
  cartera: Cartera
  operaciones: Operacion[]
}

export function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

export function esNumeroFinito(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor)
}

export function esPositivo(valor: unknown): valor is number {
  return esNumeroFinito(valor) && valor > 0
}

export function esNoNegativo(valor: unknown): valor is number {
  return esNumeroFinito(valor) && valor >= 0
}

const MAX_TIMESTAMP_MS = 8_640_000_000_000_000

export function esTimestampValido(valor: unknown): valor is number {
  return esNoNegativo(valor) && valor <= MAX_TIMESTAMP_MS
}

export function esTextoNoVacio(valor: unknown): valor is string {
  return typeof valor === 'string' && valor.trim() !== ''
}

function normalizarActivo(valor: unknown): Activo | null {
  if (!esObjeto(valor)) {
    return null
  }

  const { simbolo, cantidad, costoTotal } = valor

  if (
    !esTextoNoVacio(simbolo) ||
    !esPositivo(cantidad) ||
    !esPositivo(costoTotal)
  ) {
    return null
  }

  return { simbolo, cantidad, costoTotal }
}

export function normalizarCartera(valor: unknown): Cartera | null {
  if (!esObjeto(valor)) {
    return null
  }

  const { saldo, activos } = valor

  if (!esNoNegativo(saldo) || !Array.isArray(activos)) {
    return null
  }

  const activosNormalizados: Activo[] = []
  const simbolos = new Set<string>()

  for (const item of activos) {
    const activo = normalizarActivo(item)

    if (!activo || simbolos.has(activo.simbolo)) {
      return null
    }

    simbolos.add(activo.simbolo)
    activosNormalizados.push(activo)
  }

  return { saldo, activos: activosNormalizados }
}

export function normalizarOperacion(valor: unknown): Operacion | null {
  if (!esObjeto(valor)) {
    return null
  }

  const { tipo, simbolo, timestamp, precio, cantidad } = valor
  const id = valor.id

  if (
    (tipo !== 'compra' && tipo !== 'venta') ||
    !esTextoNoVacio(simbolo) ||
    !esTimestampValido(timestamp) ||
    !esPositivo(precio) ||
    !esPositivo(cantidad) ||
    (id !== undefined && !esTextoNoVacio(id))
  ) {
    return null
  }

  const comision = valor.comision

  if (!esNoNegativo(comision)) {
    return null
  }

  if (tipo === 'compra') {
    const monto = valor.monto
    const totalPagado = valor.totalPagado

    if (!esPositivo(monto) || !esPositivo(totalPagado)) {
      return null
    }

    const operacion: OperacionCompra = {
      ...(id === undefined ? {} : { id }),
      tipo,
      simbolo,
      timestamp,
      precio,
      monto,
      cantidad,
      comision,
      totalPagado,
    }

    return operacion
  }

  const importeBruto = valor.importeBruto
  const importeNeto = valor.importeNeto
  const gananciaRealizada = valor.gananciaRealizada

  if (
    !esPositivo(importeBruto) ||
    !esNoNegativo(importeNeto) ||
    !esNumeroFinito(gananciaRealizada)
  ) {
    return null
  }

  const operacion: OperacionVenta = {
    ...(id === undefined ? {} : { id }),
    tipo,
    simbolo,
    timestamp,
    precio,
    cantidad,
    importeBruto,
    comision,
    importeNeto,
    gananciaRealizada,
  }

  return operacion
}

export function normalizarEstadoGuardado(
  valor: unknown,
): EstadoCarteraSpot | null {
  if (!esObjeto(valor) || valor.version !== VERSION_CARTERA) {
    return null
  }

  const cartera = normalizarCartera(valor.cartera)

  if (!cartera || !Array.isArray(valor.operaciones)) {
    return null
  }

  const operaciones: Operacion[] = []

  for (const item of valor.operaciones) {
    const operacion = normalizarOperacion(item)

    if (!operacion) {
      return null
    }

    operaciones.push(operacion)
  }

  return { cartera, operaciones }
}

function obtenerAlmacenLocal(): Storage | null {
  try {
    if (typeof window === 'undefined') {
      return null
    }

    return window.localStorage
  } catch {
    return null
  }
}

export function cargarCarteraSpot(
  almacen: Storage | null = obtenerAlmacenLocal(),
): EstadoCarteraSpot {
  if (!almacen) {
    return crearEstadoInicial()
  }

  try {
    const crudo = almacen.getItem(CLAVE_ALMACEN_CARTERA)

    if (crudo === null || crudo === '') {
      return crearEstadoInicial()
    }

    const datos: unknown = JSON.parse(crudo)
    const estado = normalizarEstadoGuardado(datos)

    return estado ?? crearEstadoInicial()
  } catch {
    return crearEstadoInicial()
  }
}

export function guardarCarteraSpot(
  estado: EstadoCarteraSpot,
  almacen: Storage | null = obtenerAlmacenLocal(),
): boolean {
  if (!almacen) {
    return false
  }

  const datos: CarteraGuardada = {
    version: VERSION_CARTERA,
    cartera: estado.cartera,
    operaciones: estado.operaciones,
  }

  try {
    almacen.setItem(CLAVE_ALMACEN_CARTERA, JSON.stringify(datos))
    return true
  } catch {
    return false
  }
}

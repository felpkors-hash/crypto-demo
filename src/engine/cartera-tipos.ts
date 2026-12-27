export type Activo = {
  simbolo: string
  cantidad: number
  costoTotal: number
}

export type Cartera = {
  saldo: number
  activos: Activo[]
}

export type CodigoErrorCartera =
  | 'SALDO_INSUFICIENTE'
  | 'MONTO_INVALIDO'
  | 'PRECIO_INVALIDO'
  | 'CANTIDAD_INVALIDA'
  | 'ACTIVO_INSUFICIENTE'

export type ResultadoCartera<T> =
  | { ok: true; valor: T }
  | { ok: false; error: CodigoErrorCartera }

export type ResultadoCompra = {
  cartera: Cartera
  simbolo: string
  cantidad: number
  precio: number
  monto: number
  comision: number
  totalPagado: number
  timestamp: number
}

export type ResultadoVenta = {
  cartera: Cartera
  simbolo: string
  cantidad: number
  precio: number
  importeBruto: number
  comision: number
  importeNeto: number
  costoVendido: number
  gananciaRealizada: number
  timestamp: number
}

export type ActivoValorado = {
  simbolo: string
  cantidad: number
  precioActual: number
  valorMercado: number
  costoTotal: number
  gananciaNoRealizada: number
}

export type ValorCartera = {
  saldo: number
  valorActivos: number
  valorTotal: number
  gananciaNoRealizadaTotal: number
  activos: ActivoValorado[]
}

export type Lado = 'long' | 'short'

export type TipoOrden = 'maker' | 'taker'

export type Configuracion = {
  makerFeeRate: number
  takerFeeRate: number
  maintenanceMarginRate: number
  maxLeverage: number
}

export type DatosApertura = {
  id: string
  simbolo: string
  lado: Lado
  precio: number
  margin: number
  leverage: number
  tipoOrden: TipoOrden
  saldoDisponible: number
  timestamp: number
}

export type Posicion = {
  id: string
  simbolo: string
  lado: Lado
  entryPrice: number
  margin: number
  leverage: number
  quantity: number
  openFee: number
  tipoOrden: TipoOrden
  timestamp: number
}

export type CodigoError =
  | 'SALDO_INSUFICIENTE'
  | 'MARGEN_INVALIDO'
  | 'PRECIO_INVALIDO'
  | 'LEVERAGE_INVALIDO'
  | 'FRACCION_INVALIDA'
  | 'POSICION_DEBE_LIQUIDARSE'

export type Resultado<T> =
  | { ok: true; valor: T }
  | { ok: false; error: CodigoError }

export type ResultadoApertura = {
  posicion: Posicion
  saldoRestante: number
}

export type ResultadoLiquidacion = {
  posicionId: string
  timestamp: number
  montoDevuelto: number
  pnlNeto: number
}

export type ResultadoCierre = {
  posicionId: string
  timestamp: number
  precio: number
  tipoOrden: TipoOrden
  pnlBruto: number
  closeFee: number
  montoDevuelto: number
  pnlNeto: number
}

export type ResultadoCierreParcial = {
  resultado: ResultadoCierre
  posicionRestante: Posicion
}

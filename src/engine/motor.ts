import type {
  Configuracion,
  DatosApertura,
  Posicion,
  Resultado,
  ResultadoApertura,
  ResultadoCierre,
  ResultadoCierreParcial,
  ResultadoLiquidacion,
  TipoOrden,
} from './tipos'

export const CONFIG_POR_DEFECTO: Configuracion = {
  makerFeeRate: 0.0002,
  takerFeeRate: 0.0005,
  maintenanceMarginRate: 0.005,
  maxLeverage: 100,
}

function esPositivoFinito(valor: number): boolean {
  return Number.isFinite(valor) && valor > 0
}

function tasaComision(tipoOrden: TipoOrden, config: Configuracion): number {
  return tipoOrden === 'maker' ? config.makerFeeRate : config.takerFeeRate
}

function crearResumenCierre(
  posicionId: string,
  timestamp: number,
  precio: number,
  tipoOrden: TipoOrden,
  pnlBruto: number,
  closeFee: number,
  marginCerrado: number,
  openFeeCerrado: number,
): ResultadoCierre {
  const montoDevuelto = Math.max(0, marginCerrado + pnlBruto - closeFee)
  const pnlNeto = montoDevuelto - marginCerrado - openFeeCerrado

  return {
    posicionId,
    timestamp,
    precio,
    tipoOrden,
    pnlBruto,
    closeFee,
    montoDevuelto,
    pnlNeto,
  }
}

export function abrirPosicion(
  datos: DatosApertura,
  config: Configuracion,
): Resultado<ResultadoApertura> {
  if (!esPositivoFinito(datos.margin)) {
    return { ok: false, error: 'MARGEN_INVALIDO' }
  }

  if (!esPositivoFinito(datos.precio)) {
    return { ok: false, error: 'PRECIO_INVALIDO' }
  }

  if (
    !Number.isFinite(datos.leverage) ||
    datos.leverage < 1 ||
    datos.leverage > config.maxLeverage
  ) {
    return { ok: false, error: 'LEVERAGE_INVALIDO' }
  }

  if (!Number.isFinite(datos.saldoDisponible) || datos.saldoDisponible < 0) {
    return { ok: false, error: 'SALDO_INSUFICIENTE' }
  }

  const notional = datos.margin * datos.leverage
  const quantity = notional / datos.precio
  const openFee = notional * tasaComision(datos.tipoOrden, config)
  const costoApertura = datos.margin + openFee

  if (datos.saldoDisponible < costoApertura) {
    return { ok: false, error: 'SALDO_INSUFICIENTE' }
  }

  const posicion: Posicion = {
    id: datos.id,
    simbolo: datos.simbolo,
    lado: datos.lado,
    entryPrice: datos.precio,
    margin: datos.margin,
    leverage: datos.leverage,
    quantity,
    openFee,
    tipoOrden: datos.tipoOrden,
    timestamp: datos.timestamp,
  }

  return {
    ok: true,
    valor: {
      posicion,
      saldoRestante: datos.saldoDisponible - costoApertura,
    },
  }
}

export function calcularPnL(posicion: Posicion, markPrice: number): number {
  if (posicion.lado === 'long') {
    return (markPrice - posicion.entryPrice) * posicion.quantity
  }

  return (posicion.entryPrice - markPrice) * posicion.quantity
}

export function precioLiquidacion(
  posicion: Posicion,
  config: Configuracion,
): number {
  const mmrMasTaker = config.maintenanceMarginRate + config.takerFeeRate

  if (posicion.lado === 'long') {
    return (
      (posicion.quantity * posicion.entryPrice - posicion.margin) /
      (posicion.quantity * (1 - mmrMasTaker))
    )
  }

  return (
    (posicion.margin + posicion.quantity * posicion.entryPrice) /
    (posicion.quantity * (1 + mmrMasTaker))
  )
}

export function verificarLiquidacion(
  posicion: Posicion,
  markPrice: number,
  config: Configuracion,
): boolean {
  if (!esPositivoFinito(markPrice)) {
    return false
  }

  const pnl = calcularPnL(posicion, markPrice)
  const margenRequerido =
    posicion.quantity *
    markPrice *
    (config.maintenanceMarginRate + config.takerFeeRate)

  return posicion.margin + pnl <= margenRequerido
}

export function liquidarPosicion(
  posicion: Posicion,
  timestamp: number,
): Resultado<ResultadoLiquidacion> {
  return {
    ok: true,
    valor: {
      posicionId: posicion.id,
      timestamp,
      montoDevuelto: 0,
      pnlNeto: -posicion.margin - posicion.openFee,
    },
  }
}

export function evaluarLiquidaciones(
  posiciones: Posicion[],
  markPrice: number,
  config: Configuracion,
  timestamp: number,
): Resultado<ResultadoLiquidacion[]> {
  if (!esPositivoFinito(markPrice)) {
    return { ok: true, valor: [] }
  }

  const liquidadas: ResultadoLiquidacion[] = []

  for (const posicion of posiciones) {
    if (!verificarLiquidacion(posicion, markPrice, config)) {
      continue
    }

    const liquidacion = liquidarPosicion(posicion, timestamp)

    if (!liquidacion.ok) {
      return liquidacion
    }

    liquidadas.push(liquidacion.valor)
  }

  return { ok: true, valor: liquidadas }
}

export function cerrarPosicion(
  posicion: Posicion,
  precio: number,
  tipoOrden: TipoOrden,
  config: Configuracion,
  timestamp: number,
): Resultado<ResultadoCierre> {
  if (!esPositivoFinito(precio)) {
    return { ok: false, error: 'PRECIO_INVALIDO' }
  }

  if (verificarLiquidacion(posicion, precio, config)) {
    return { ok: false, error: 'POSICION_DEBE_LIQUIDARSE' }
  }

  const pnlBruto = calcularPnL(posicion, precio)
  const closeFee =
    posicion.quantity * precio * tasaComision(tipoOrden, config)

  return {
    ok: true,
    valor: crearResumenCierre(
      posicion.id,
      timestamp,
      precio,
      tipoOrden,
      pnlBruto,
      closeFee,
      posicion.margin,
      posicion.openFee,
    ),
  }
}

export function cierreParcial(
  posicion: Posicion,
  fraccion: number,
  precio: number,
  tipoOrden: TipoOrden,
  config: Configuracion,
  timestamp: number,
): Resultado<ResultadoCierreParcial> {
  if (!Number.isFinite(fraccion) || fraccion <= 0 || fraccion >= 1) {
    return { ok: false, error: 'FRACCION_INVALIDA' }
  }

  if (!esPositivoFinito(precio)) {
    return { ok: false, error: 'PRECIO_INVALIDO' }
  }

  if (verificarLiquidacion(posicion, precio, config)) {
    return { ok: false, error: 'POSICION_DEBE_LIQUIDARSE' }
  }

  const marginCerrado = posicion.margin * fraccion
  const quantityCerrada = posicion.quantity * fraccion
  const openFeeCerrado = posicion.openFee * fraccion
  const pnlBruto =
    (posicion.lado === 'long'
      ? precio - posicion.entryPrice
      : posicion.entryPrice - precio) * quantityCerrada
  const closeFee =
    quantityCerrada * precio * tasaComision(tipoOrden, config)

  const posicionRestante: Posicion = {
    ...posicion,
    margin: posicion.margin - marginCerrado,
    quantity: posicion.quantity - quantityCerrada,
    openFee: posicion.openFee - openFeeCerrado,
  }

  return {
    ok: true,
    valor: {
      resultado: crearResumenCierre(
        posicion.id,
        timestamp,
        precio,
        tipoOrden,
        pnlBruto,
        closeFee,
        marginCerrado,
        openFeeCerrado,
      ),
      posicionRestante,
    },
  }
}

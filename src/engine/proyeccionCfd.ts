import type {
  CostosProyeccionCfd,
  EntradaProyeccionCfd,
  ProyeccionCfd,
  ResultadoProyeccionCfd,
} from './proyeccionCfd-tipos'

const APALANCAMIENTO_MAXIMO = 100
const HORIZONTE_HORAS_MAXIMO = 8760
const VALOR_MAXIMO = 1_000_000_000_000
const TASA_COSTO_MAXIMA = 1
const DECIMALES_MAXIMOS = 12
const DECIMALES_APALANCAMIENTO_MAXIMOS = 4

function decimalesRepresentados(valor: number): number {
  const [mantisa, exponenteTexto] = valor.toString().toLowerCase().split('e')
  const decimalesMantisa = mantisa.includes('.')
    ? mantisa.length - mantisa.indexOf('.') - 1
    : 0
  const exponente = exponenteTexto === undefined ? 0 : Number(exponenteTexto)

  return Math.max(0, decimalesMantisa - exponente)
}

function tienePrecisionPermitida(valor: number, decimalesMaximos: number): boolean {
  return decimalesRepresentados(valor) <= decimalesMaximos
}

function esTasaValida(valor: number): boolean {
  return Number.isFinite(valor) && valor >= 0 && valor <= TASA_COSTO_MAXIMA
}

function sonCostosValidos(costos: CostosProyeccionCfd): boolean {
  return (
    costos !== null &&
    typeof costos === 'object' &&
    esTasaValida(costos.tasaComisionApertura) &&
    esTasaValida(costos.tasaComisionCierre) &&
    esTasaValida(costos.tasaFinanciacionDiaria)
  )
}

function validarEntrada(
  entrada: EntradaProyeccionCfd,
): ResultadoProyeccionCfd | null {
  if (entrada === null || typeof entrada !== 'object') {
    return { ok: false, error: 'ENTRADA_INVALIDA' }
  }

  if (
    typeof entrada.simbolo !== 'string' ||
    !/^[A-Z0-9][A-Z0-9._/-]{0,31}$/.test(entrada.simbolo)
  ) {
    return { ok: false, error: 'SIMBOLO_INVALIDO' }
  }

  if (typeof entrada.moneda !== 'string' || !/^[A-Z0-9]{3,10}$/.test(entrada.moneda)) {
    return { ok: false, error: 'MONEDA_INVALIDA' }
  }

  if (entrada.direccion !== 'long' && entrada.direccion !== 'short') {
    return { ok: false, error: 'DIRECCION_INVALIDA' }
  }

  if (
    !Number.isFinite(entrada.precioEntradaReferencia) ||
    entrada.precioEntradaReferencia <= 0 ||
    entrada.precioEntradaReferencia > VALOR_MAXIMO
  ) {
    return { ok: false, error: 'PRECIO_ENTRADA_INVALIDO' }
  }

  if (
    !Number.isFinite(entrada.precioSalidaHipotetico) ||
    entrada.precioSalidaHipotetico <= 0 ||
    entrada.precioSalidaHipotetico > VALOR_MAXIMO
  ) {
    return { ok: false, error: 'PRECIO_SALIDA_INVALIDO' }
  }

  if (
    !Number.isFinite(entrada.margenSimulado) ||
    entrada.margenSimulado <= 0 ||
    entrada.margenSimulado > VALOR_MAXIMO
  ) {
    return { ok: false, error: 'MARGEN_INVALIDO' }
  }

  if (
    !Number.isFinite(entrada.apalancamiento) ||
    entrada.apalancamiento < 1 ||
    entrada.apalancamiento > APALANCAMIENTO_MAXIMO
  ) {
    return { ok: false, error: 'APALANCAMIENTO_INVALIDO' }
  }

  if (
    !Number.isInteger(entrada.horizonteHoras) ||
    entrada.horizonteHoras < 1 ||
    entrada.horizonteHoras > HORIZONTE_HORAS_MAXIMO
  ) {
    return { ok: false, error: 'HORIZONTE_INVALIDO' }
  }

  if (!sonCostosValidos(entrada.costos)) {
    return { ok: false, error: 'COSTOS_INVALIDOS' }
  }

  if (
    typeof entrada.versionModelo !== 'string' ||
    entrada.versionModelo.trim().length < 1 ||
    entrada.versionModelo.length > 64
  ) {
    return { ok: false, error: 'VERSION_MODELO_INVALIDA' }
  }

  const valoresConPrecision = [
    entrada.precioEntradaReferencia,
    entrada.precioSalidaHipotetico,
    entrada.margenSimulado,
    entrada.costos.tasaComisionApertura,
    entrada.costos.tasaComisionCierre,
    entrada.costos.tasaFinanciacionDiaria,
  ]

  if (valoresConPrecision.some((valor) => !tienePrecisionPermitida(valor, DECIMALES_MAXIMOS))) {
    return { ok: false, error: 'PRECISION_INVALIDA' }
  }

  if (!tienePrecisionPermitida(entrada.apalancamiento, DECIMALES_APALANCAMIENTO_MAXIMOS)) {
    return { ok: false, error: 'PRECISION_INVALIDA' }
  }

  return null
}

/**
 * Calcula un resultado condicional a dos precios de referencia proporcionados.
 * Usa payoff lineal: notional = margen × apalancamiento y cantidad =
 * notional / precio de entrada. Cobra las comisiones sobre los notionals de
 * apertura y salida, y financiación simple sobre el notional inicial por cada
 * periodo de 24 horas, sin capitalización y con la misma tasa para Long/Short.
 *
 * No estima precios futuros ni incluye probabilidades, liquidación, spread,
 * protección de saldo negativo o costos distintos de los declarados. Los
 * importes quedan en la moneda de cotización indicada por la entrada.
 */
export function proyectarEscenarioCfd(
  entrada: EntradaProyeccionCfd,
): ResultadoProyeccionCfd {
  const error = validarEntrada(entrada)

  if (error !== null) {
    return error
  }

  const notionalApertura = entrada.margenSimulado * entrada.apalancamiento
  const cantidad = notionalApertura / entrada.precioEntradaReferencia
  const notionalSalida = cantidad * entrada.precioSalidaHipotetico
  const diferenciaPrecio =
    entrada.direccion === 'long'
      ? entrada.precioSalidaHipotetico - entrada.precioEntradaReferencia
      : entrada.precioEntradaReferencia - entrada.precioSalidaHipotetico
  const pnlBruto = cantidad * diferenciaPrecio
  const comisionApertura =
    notionalApertura * entrada.costos.tasaComisionApertura
  const comisionCierre = notionalSalida * entrada.costos.tasaComisionCierre
  const financiacion =
    notionalApertura *
    entrada.costos.tasaFinanciacionDiaria *
    (entrada.horizonteHoras / 24)
  const costoTotal = comisionApertura + comisionCierre + financiacion
  const pnlNeto = pnlBruto - costoTotal
  const capitalFinalHipotetico = entrada.margenSimulado + pnlNeto
  const retornoSobreMargen = pnlNeto / entrada.margenSimulado

  const valoresCalculados = [
    notionalApertura,
    cantidad,
    notionalSalida,
    pnlBruto,
    comisionApertura,
    comisionCierre,
    financiacion,
    costoTotal,
    pnlNeto,
    capitalFinalHipotetico,
    retornoSobreMargen,
  ]

  if (!valoresCalculados.every(Number.isFinite)) {
    return { ok: false, error: 'RESULTADO_NO_FINITO' }
  }

  const proyeccion: ProyeccionCfd = {
    simbolo: entrada.simbolo,
    moneda: entrada.moneda,
    direccion: entrada.direccion,
    versionModelo: entrada.versionModelo.trim(),
    horizonteHoras: entrada.horizonteHoras,
    exposicion: {
      cantidad,
      notionalApertura,
      notionalSalida,
      moneda: entrada.moneda,
    },
    pnlBruto,
    costos: {
      comisionApertura,
      comisionCierre,
      financiacion,
      total: costoTotal,
    },
    pnlNeto,
    capitalFinalHipotetico,
    retornoSobreMargen,
  }

  return { ok: true, valor: proyeccion }
}

export type DireccionProyeccionCfd = 'long' | 'short'

export type CostosProyeccionCfd = {
  /** Tasa decimal sobre el notional de entrada; por ejemplo, 0.001 = 0.1 %. */
  tasaComisionApertura: number
  /** Tasa decimal sobre el notional de salida. */
  tasaComisionCierre: number
  /** Cargo decimal simple por cada periodo de 24 horas, igual para Long y Short. */
  tasaFinanciacionDiaria: number
}

export type EntradaProyeccionCfd = {
  simbolo: string
  /** Divisa de cotización; todos los importes de este escenario usan esta unidad. */
  moneda: string
  direccion: DireccionProyeccionCfd
  /** Precio por unidad del activo, expresado en `moneda`. */
  precioEntradaReferencia: number
  /** Precio de salida supuesto por quien crea el escenario; no es una estimación del motor. */
  precioSalidaHipotetico: number
  /** Capital hipotético asignado como margen, en `moneda`. */
  margenSimulado: number
  /** Exposición lineal calculada como `margenSimulado * apalancamiento`. */
  apalancamiento: number
  horizonteHoras: number
  costos: CostosProyeccionCfd
  versionModelo: string
}

export type ExposicionNotionalCfd = {
  cantidad: number
  notionalApertura: number
  notionalSalida: number
  moneda: string
}

export type CostosCalculadosCfd = {
  comisionApertura: number
  comisionCierre: number
  financiacion: number
  total: number
}

export type ProyeccionCfd = {
  simbolo: string
  moneda: string
  direccion: DireccionProyeccionCfd
  versionModelo: string
  horizonteHoras: number
  exposicion: ExposicionNotionalCfd
  pnlBruto: number
  costos: CostosCalculadosCfd
  pnlNeto: number
  capitalFinalHipotetico: number
  retornoSobreMargen: number
}

export type CodigoErrorProyeccionCfd =
  | 'ENTRADA_INVALIDA'
  | 'SIMBOLO_INVALIDO'
  | 'MONEDA_INVALIDA'
  | 'DIRECCION_INVALIDA'
  | 'PRECIO_ENTRADA_INVALIDO'
  | 'PRECIO_SALIDA_INVALIDO'
  | 'MARGEN_INVALIDO'
  | 'APALANCAMIENTO_INVALIDO'
  | 'HORIZONTE_INVALIDO'
  | 'COSTOS_INVALIDOS'
  | 'VERSION_MODELO_INVALIDA'
  | 'PRECISION_INVALIDA'
  | 'RESULTADO_NO_FINITO'

export type ResultadoProyeccionCfd =
  | { ok: true; valor: ProyeccionCfd }
  | { ok: false; error: CodigoErrorProyeccionCfd }

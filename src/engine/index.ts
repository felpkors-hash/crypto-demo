export {
  CONFIG_POR_DEFECTO,
  abrirPosicion,
  calcularPnL,
  cerrarPosicion,
  cierreParcial,
  liquidarPosicion,
  precioLiquidacion,
  verificarLiquidacion,
} from './motor'

export type {
  CodigoError,
  Configuracion,
  DatosApertura,
  Lado,
  Posicion,
  Resultado,
  ResultadoApertura,
  ResultadoCierre,
  ResultadoCierreParcial,
  ResultadoLiquidacion,
  TipoOrden,
} from './tipos'

export {
  TARIFA_TAKER,
  comprarActivo,
  valorCartera,
  venderActivo,
} from './cartera'

export type {
  Activo,
  ActivoValorado,
  Cartera,
  CodigoErrorCartera,
  ResultadoCartera,
  ResultadoCompra,
  ResultadoVenta,
  ValorCartera,
} from './cartera-tipos'

export {
  CONFIG_POR_DEFECTO,
  abrirPosicion,
  calcularPnL,
  cerrarPosicion,
  cierreParcial,
  evaluarLiquidaciones,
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

export { proyectarEscenarioCfd } from './proyeccionCfd'

export type {
  CodigoErrorProyeccionCfd,
  CostosCalculadosCfd,
  CostosProyeccionCfd,
  DireccionProyeccionCfd,
  EntradaProyeccionCfd,
  ExposicionNotionalCfd,
  ProyeccionCfd,
  ResultadoProyeccionCfd,
} from './proyeccionCfd-tipos'

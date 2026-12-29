export type EstadoMercado = 'activo' | 'no-disponible'

export type MotivoNoDisponible =
  | 'par-no-existe'
  | 'activo-migrado'
  | 'proveedor-no-disponible'
  | 'otro'

export type TipoMercado = 'criptomoneda' | 'materia-prima' | 'activo-real'

export type ProveedorMercado = 'binance'

export type InstrumentoMercado = {
  /** Identificador estable del activo dentro de la app. */
  id: string
  /** Código del activo (ej. BTC). */
  codigo: string
  /** Nombre legible del activo. */
  nombre: string
  /** Categoría principal / sector. */
  categoria: string
  /** Clasificaciones temáticas adicionales (puede pertenecer a varias). */
  subcategorias: readonly string[]
  /** Par de trading en el proveedor (ej. BTC/USDT). */
  par: string
  /** Símbolo de mercado del proveedor (ej. BTCUSDT). */
  simbolo: string
  /** Moneda de cotización (ej. USDT). */
  monedaCotizacion: string
  proveedor: ProveedorMercado
  tipoMercado: TipoMercado
  estadoMercado: EstadoMercado
  /** Motivo por el que el mercado no está disponible, si aplica. */
  motivoNoDisponible?: MotivoNoDisponible
  /** Par alternativo sugerido cuando el activo migró (ej. POL). */
  parAlternativo?: string
  decimalesCantidad: number
}

export type EstadoPrecioMercado =
  | 'cargando'
  | 'disponible'
  | 'temporalmente-no-disponible'
  | 'mercado-no-soportado'
  | 'desactualizado'
  | 'error-api'

export type PrecioMercado = {
  /** Símbolo de mercado del proveedor. */
  simbolo: string
  /** Último precio conocido. `null` cuando no hay precio. */
  precio: number | null
  /** Variación porcentual de 24 horas. */
  cambio24h: number | null
  /** Volumen de cotización de 24 horas (en moneda de cotización). */
  volumen24h: number | null
  /** Marca de tiempo de la última actualización (ms, epoch). */
  actualizadoEn: number | null
  /** Proveedor de origen del dato. */
  fuente: ProveedorMercado
  /** Estado explícito del precio. Nunca se muestra un precio cero como sustituto. */
  estado: EstadoPrecioMercado
  /** Mensaje legible del estado, para mostrar al usuario. */
  mensajeEstado?: string
}

export type MercadosPorCategoria = Record<string, InstrumentoMercado[]>

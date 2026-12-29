export type EstadoMercado = 'activo' | 'no-disponible'

export type MotivoNoDisponible =
  | 'par-no-existe'
  | 'activo-migrado'
  | 'proveedor-no-disponible'
  | 'otro'

export type TipoMercado = 'criptomoneda' | 'materia-prima' | 'otro-activo' | 'indice'

export type ProveedorMercado = 'binance'

export interface ActivoCatalogo {
  /** Identificador estable del activo dentro de la app. */
  readonly id: string
  /** Código del activo (ej. BTC). */
  readonly codigo: string
  /** Nombre legible del activo. */
  readonly nombre: string
  /** Categoría principal / sector. */
  readonly categoria: TipoMercado
  /** Clasificaciones temáticas adicionales (puede pertenecer a varias). */
  readonly subcategorias: readonly string[]
  /** Par de trading en el proveedor (ej. BTC/USDT). */
  readonly par: string
  /** Símbolo de mercado del proveedor (ej. BTCUSDT). */
  readonly simbolo: string
  /** Moneda de cotización (ej. USDT). */
  readonly monedaCotizacion: string
  proveedor: ProveedorMercado
  tipoMercado: TipoMercado
  estadoMercado: EstadoMercado
  /** Motivo por el que el mercado no está disponible, si aplica. */
  readonly motivoNoDisponible?: MotivoNoDisponible
  /** Par alternativo sugerido cuando el activo migró (ej. POL). */
  readonly parAlternativo?: string
  readonly simboloAlternativo?: string
  readonly decimalesCantidad: number
}

export const ACTIVOS: readonly ActivoCatalogo[] = [
  {
    id: 'btc',
    simbolo: 'BTCUSDT',
    codigo: 'BTC',
    nombre: 'Bitcoin',
    par: 'BTC/USDT',
    monedaCotizacion: 'USDT',
    proveedor: 'binance',
    tipoMercado: 'criptomoneda',
    estadoMercado: 'activo',
    categoria: 'criptomoneda',
    subcategorias: ['reserva-de-valor', 'layer-1'],
    decimalesCantidad: 8,
  },
  {
    id: 'eth',
    simbolo: 'ETHUSDT',
    codigo: 'ETH',
    nombre: 'Ethereum',
    par: 'ETH/USDT',
    monedaCotizacion: 'USDT',
    proveedor: 'binance',
    tipoMercado: 'criptomoneda',
    estadoMercado: 'activo',
    categoria: 'criptomoneda',
    subcategorias: ['layer-1', 'contratos-inteligentes'],
    decimalesCantidad: 6,
  },
  {
    id: 'sol',
    simbolo: 'SOLUSDT',
    codigo: 'SOL',
    nombre: 'Solana',
    par: 'SOL/USDT',
    monedaCotizacion: 'USDT',
    proveedor: 'binance',
    tipoMercado: 'criptomoneda',
    estadoMercado: 'activo',
    categoria: 'criptomoneda',
    subcategorias: ['layer-1'],
    decimalesCantidad: 4,
  },
  {
    id: 'bnb',
    simbolo: 'BNBUSDT',
    codigo: 'BNB',
    nombre: 'BNB',
    par: 'BNB/USDT',
    monedaCotizacion: 'USDT',
    proveedor: 'binance',
    tipoMercado: 'criptomoneda',
    estadoMercado: 'activo',
    categoria: 'criptomoneda',
    subcategorias: ['layer-1', 'exchange-token'],
    decimalesCantidad: 4,
  },
  {
    id: 'ada',
    simbolo: 'ADAUSDT',
    codigo: 'ADA',
    nombre: 'Cardano',
    par: 'ADA/USDT',
    monedaCotizacion: 'USDT',
    proveedor: 'binance',
    tipoMercado: 'criptomoneda',
    estadoMercado: 'activo',
    categoria: 'criptomoneda',
    subcategorias: ['layer-1'],
    decimalesCantidad: 6,
  },
  {
    id: 'dot',
    simbolo: 'DOTUSDT',
    codigo: 'DOT',
    nombre: 'Polkadot',
    par: 'DOT/USDT',
    monedaCotizacion: 'USDT',
    proveedor: 'binance',
    tipoMercado: 'criptomoneda',
    estadoMercado: 'activo',
    categoria: 'criptomoneda',
    subcategorias: ['layer-1', 'interoperabilidad'],
    decimalesCantidad: 6,
  },
  {
    id: 'doge',
    simbolo: 'DOGEUSDT',
    codigo: 'DOGE',
    nombre: 'Dogecoin',
    par: 'DOGE/USDT',
    monedaCotizacion: 'USDT',
    proveedor: 'binance',
    tipoMercado: 'criptomoneda',
    estadoMercado: 'activo',
    categoria: 'criptomoneda',
    subcategorias: ['memecoin'],
    decimalesCantidad: 4,
  },
  {
    id: 'matic',
    simbolo: 'MATICUSDT',
    codigo: 'MATIC',
    nombre: 'Polygon',
    par: 'MATIC/USDT',
    monedaCotizacion: 'USDT',
    proveedor: 'binance',
    tipoMercado: 'criptomoneda',
    estadoMercado: 'no-disponible',
    motivoNoDisponible: 'activo-migrado',
    simboloAlternativo: 'POLUSDT',
    parAlternativo: 'POL/USDT',
    categoria: 'criptomoneda',
    subcategorias: ['layer-2'],
    decimalesCantidad: 4,
  },
  {
    id: 'dotcom',
    simbolo: 'DOTCOM',
    codigo: 'DOTCOM',
    nombre: 'Índice Tech',
    par: 'TECH/USDT',
    monedaCotizacion: 'USDT',
    proveedor: 'binance',
    tipoMercado: 'indice',
    estadoMercado: 'no-disponible',
    motivoNoDisponible: 'par-no-existe',
    categoria: 'indice',
    subcategorias: [],
    decimalesCantidad: 2,
  },
  {
    id: 'oro',
    simbolo: 'ORO',
    codigo: 'ORO',
    nombre: 'Oro USD',
    par: 'ORO/USDT',
    monedaCotizacion: 'USDT',
    proveedor: 'binance',
    tipoMercado: 'materia-prima',
    estadoMercado: 'no-disponible',
    motivoNoDisponible: 'par-no-existe',
    simboloAlternativo: 'PAXGUSDT',
    parAlternativo: 'PAXG/USDT',
    categoria: 'materia-prima',
    subcategorias: ['metal-precioso'],
    decimalesCantidad: 2,
  },
  {
    id: 'petro',
    simbolo: 'PETRO',
    codigo: 'PETRO',
    nombre: 'Petróleo Brent',
    par: 'PETRO/USDT',
    monedaCotizacion: 'USDT',
    proveedor: 'binance',
    tipoMercado: 'materia-prima',
    estadoMercado: 'no-disponible',
    motivoNoDisponible: 'par-no-existe',
    categoria: 'materia-prima',
    subcategorias: ['energia'],
    decimalesCantidad: 2,
  },
] as const

export type SimboloActivo = (typeof ACTIVOS)[number]['simbolo']
export type CodigoActivo = (typeof ACTIVOS)[number]['codigo']

// Símbolos de mercados realmente soportados por Binance (estado activo).
// Se usan para abrir streams WebSocket y solicitar precios; así no se
// solicitan pares inexistentes.
export const ACTIVOS_SOPORTADOS: readonly ActivoCatalogo[] = ACTIVOS.filter(
  (activo) => activo.estadoMercado === 'activo',
)

export const SIMBOLOS_ACTIVOS: readonly SimboloActivo[] = ACTIVOS_SOPORTADOS.map(
  (activo) => activo.simbolo,
)

export const SIMBOLO_BTC: SimboloActivo = 'BTCUSDT'

// Se conserva para la interfaz actual, que todavía opera solo con BTC.
export const SIMBOLO: SimboloActivo = SIMBOLO_BTC

export function esSimboloActivo(valor: unknown): valor is SimboloActivo {
  return (
    typeof valor === 'string' &&
    (SIMBOLOS_ACTIVOS as readonly string[]).includes(valor)
  )
}

export function esSimboloEnCatalogo(valor: unknown): valor is SimboloActivo {
  return (
    typeof valor === 'string' &&
    (ACTIVOS.map((a) => a.simbolo) as readonly string[]).includes(valor)
  )
}

export function obtenerActivo(
  simbolo: string,
): ActivoCatalogo | undefined {
  return ACTIVOS.find((activo) => activo.simbolo === simbolo)
}

export function obtenerActivoPorCodigo(
  codigo: string,
): ActivoCatalogo | undefined {
  return ACTIVOS.find((activo) => activo.codigo === codigo)
}

export function activosPorCategoria(): Record<string, readonly ActivoCatalogo[]> {
  const grupos: Record<string, ActivoCatalogo[]> = {}

  for (const activo of ACTIVOS) {
    ;(grupos[activo.categoria] ??= []).push(activo)
  }

  return grupos
}

export function obtenerSectores(): readonly { clave: string; etiqueta: string }[] {
  const orden: Record<string, number> = {
    criptomoneda: 0,
    'materia-prima': 1,
    indice: 2,
    'otro-activo': 3,
  }

  return Object.entries(activosPorCategoria())
    .filter(([, activos]) => activos.length > 0)
    .map(([clave]) => ({
      clave,
      etiqueta: etiquetaDeSector(clave),
    }))
    .sort((a, b) => (orden[a.clave] ?? 99) - (orden[b.clave] ?? 99))
}

function etiquetaDeSector(clave: string): string {
  switch (clave) {
    case 'criptomoneda':
      return 'Criptomonedas'
    case 'materia-prima':
      return 'Materias primas'
    case 'indice':
      return 'Índices'
    case 'otro-activo':
      return 'Otros activos'
    default:
      return clave
  }
}

export type CategoriaActivo = 'criptomoneda' | 'materia-prima'

export interface ActivoCatalogo {
  readonly codigo: string
  readonly nombre: string
  readonly categoria: CategoriaActivo
  readonly par: string
  readonly simbolo: string
  readonly monedaCotizacion: string
  readonly apalancable: boolean
  readonly decimalesCantidad: number
  readonly decimalesPrecio: number
}

export const ACTIVOS = [
  {
    simbolo: 'BTCUSDT',
    codigo: 'BTC',
    nombre: 'Bitcoin',
    par: 'BTC/USDT',
    monedaCotizacion: 'USDT',
    apalancable: true,
    categoria: 'criptomoneda',
    decimalesPrecio: 2,
    decimalesCantidad: 8,
  },
  {
    simbolo: 'ETHUSDT',
    codigo: 'ETH',
    nombre: 'Ethereum',
    par: 'ETH/USDT',
    monedaCotizacion: 'USDT',
    apalancable: true,
    categoria: 'criptomoneda',
    decimalesPrecio: 2,
    decimalesCantidad: 6,
  },
  {
    simbolo: 'SOLUSDT',
    codigo: 'SOL',
    nombre: 'Solana',
    par: 'SOL/USDT',
    monedaCotizacion: 'USDT',
    apalancable: true,
    categoria: 'criptomoneda',
    decimalesPrecio: 2,
    decimalesCantidad: 4,
  },
  {
    simbolo: 'BNBUSDT',
    codigo: 'BNB',
    nombre: 'BNB',
    par: 'BNB/USDT',
    monedaCotizacion: 'USDT',
    apalancable: true,
    categoria: 'criptomoneda',
    decimalesPrecio: 2,
    decimalesCantidad: 4,
  },
  {
    simbolo: 'ADAUSDT',
    codigo: 'ADA',
    nombre: 'Cardano',
    par: 'ADA/USDT',
    monedaCotizacion: 'USDT',
    apalancable: true,
    categoria: 'criptomoneda',
    decimalesPrecio: 2,
    decimalesCantidad: 6,
  },
  {
    simbolo: 'DOTUSDT',
    codigo: 'DOT',
    nombre: 'Polkadot',
    par: 'DOT/USDT',
    monedaCotizacion: 'USDT',
    apalancable: true,
    categoria: 'criptomoneda',
    decimalesPrecio: 2,
    decimalesCantidad: 6,
  },
  {
    simbolo: 'DOGEUSDT',
    codigo: 'DOGE',
    nombre: 'Dogecoin',
    par: 'DOGE/USDT',
    monedaCotizacion: 'USDT',
    apalancable: true,
    categoria: 'criptomoneda',
    decimalesPrecio: 2,
    decimalesCantidad: 4,
  },
  {
    simbolo: 'POLUSDT',
    codigo: 'POL',
    nombre: 'Polygon',
    par: 'POL/USDT',
    monedaCotizacion: 'USDT',
    apalancable: true,
    categoria: 'criptomoneda',
    decimalesPrecio: 2,
    decimalesCantidad: 1,
  },
  {
    simbolo: 'PAXGUSDT',
    codigo: 'PAXG',
    nombre: 'Oro tokenizado (PAXG)',
    par: 'PAXG/USDT',
    monedaCotizacion: 'USDT',
    apalancable: true,
    categoria: 'materia-prima',
    decimalesPrecio: 2,
    decimalesCantidad: 4,
  },
] as const satisfies readonly ActivoCatalogo[]

export type SimboloActivo = (typeof ACTIVOS)[number]['simbolo']
export type CodigoActivo = (typeof ACTIVOS)[number]['codigo']
export type ActivoCatalogoLiteral = (typeof ACTIVOS)[number]

export const ACTIVOS_SOPORTADOS = ACTIVOS
export const ACTIVOS_APALANCABLES = ACTIVOS.filter(
  (activo) => activo.apalancable,
)

export const SIMBOLOS_ACTIVOS: readonly SimboloActivo[] = ACTIVOS.map(
  (activo): SimboloActivo => activo.simbolo,
)

export const SIMBOLOS_FUTUROS: readonly SimboloActivo[] =
  ACTIVOS_APALANCABLES.map((activo): SimboloActivo => activo.simbolo)

export const SIMBOLO_BTC: SimboloActivo = 'BTCUSDT'
export const SIMBOLO: SimboloActivo = SIMBOLO_BTC

export function esSimboloActivo(valor: unknown): valor is SimboloActivo {
  return (
    typeof valor === 'string' &&
    (SIMBOLOS_ACTIVOS as readonly string[]).includes(valor)
  )
}

export function esSimboloEnCatalogo(valor: unknown): valor is SimboloActivo {
  return esSimboloActivo(valor)
}

export function obtenerActivo(
  simbolo: string,
): ActivoCatalogoLiteral | undefined {
  return ACTIVOS.find((activo) => activo.simbolo === simbolo)
}

export function obtenerActivoPorCodigo(
  codigo: string,
): ActivoCatalogoLiteral | undefined {
  return ACTIVOS.find((activo) => activo.codigo === codigo)
}

export function activosPorCategoria(): Record<
  CategoriaActivo,
  readonly ActivoCatalogo[]
> {
  return {
    criptomoneda: ACTIVOS.filter(
      (activo) => activo.categoria === 'criptomoneda',
    ),
    'materia-prima': ACTIVOS.filter(
      (activo) => activo.categoria === 'materia-prima',
    ),
  }
}

export function obtenerSectores(): readonly {
  clave: CategoriaActivo
  etiqueta: string
}[] {
  return [
    { clave: 'criptomoneda', etiqueta: 'Criptomonedas' },
    { clave: 'materia-prima', etiqueta: 'Materias primas' },
  ]
}

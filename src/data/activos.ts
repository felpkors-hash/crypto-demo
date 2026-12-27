export const ACTIVOS = [
  {
    simbolo: 'BTCUSDT',
    codigo: 'BTC',
    nombre: 'Bitcoin',
    par: 'BTC/USDT',
    decimalesCantidad: 8,
  },
  {
    simbolo: 'ETHUSDT',
    codigo: 'ETH',
    nombre: 'Ethereum',
    par: 'ETH/USDT',
    decimalesCantidad: 6,
  },
  {
    simbolo: 'SOLUSDT',
    codigo: 'SOL',
    nombre: 'Solana',
    par: 'SOL/USDT',
    decimalesCantidad: 4,
  },
  {
    simbolo: 'BNBUSDT',
    codigo: 'BNB',
    nombre: 'BNB',
    par: 'BNB/USDT',
    decimalesCantidad: 4,
  },
] as const

export type SimboloActivo = (typeof ACTIVOS)[number]['simbolo']
export type CodigoActivo = (typeof ACTIVOS)[number]['codigo']
export type ActivoCatalogo = (typeof ACTIVOS)[number]

export const SIMBOLOS_ACTIVOS: readonly SimboloActivo[] = ACTIVOS.map(
  (activo) => activo.simbolo,
)

export const SIMBOLO_BTC: SimboloActivo = 'BTCUSDT'

// Se conserva para la interfaz actual, que todavía opera solo con BTC.
export const SIMBOLO = SIMBOLO_BTC

export function esSimboloActivo(valor: unknown): valor is SimboloActivo {
  return (
    typeof valor === 'string' &&
    (SIMBOLOS_ACTIVOS as readonly string[]).includes(valor)
  )
}

export function obtenerActivo(
  simbolo: string,
): ActivoCatalogo | undefined {
  return ACTIVOS.find((activo) => activo.simbolo === simbolo)
}

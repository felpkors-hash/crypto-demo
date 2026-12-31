import { readFile } from 'node:fs/promises'

const archivoCatalogo = new URL('../src/data/activos.ts', import.meta.url)
const inicioCatalogo = 'export const ACTIVOS ='
const finCatalogo = '] as const'
const codigoFuente = await readFile(archivoCatalogo, 'utf8')
const inicio = codigoFuente.indexOf(inicioCatalogo)
const fin = codigoFuente.indexOf(finCatalogo, inicio)

if (inicio === -1 || fin === -1) {
  throw new Error('No se pudo encontrar la lista ACTIVOS en src/data/activos.ts')
}

const fragmentoCatalogo = codigoFuente.slice(inicio, fin)
const activos = [...fragmentoCatalogo.matchAll(/\{([^{}]+)\}/g)].map(
  ([, bloque]) => {
    const simbolo = bloque.match(/simbolo:\s*'([^']+)'/)?.[1]
    const apalancable = bloque.match(/apalancable:\s*(true|false)/)?.[1]

    if (!simbolo || apalancable === undefined) {
      throw new Error('Hay un activo sin símbolo o sin indicador apalancable')
    }

    return { simbolo, apalancable: apalancable === 'true' }
  },
)

if (activos.length === 0) {
  throw new Error('El catálogo no contiene activos para verificar')
}

async function obtenerEstados(url, mercado) {
  const respuesta = await fetch(url, { signal: AbortSignal.timeout(15_000) })

  if (!respuesta.ok) {
    throw new Error(
      `Binance ${mercado} exchangeInfo respondió HTTP ${respuesta.status}`,
    )
  }

  const datos = await respuesta.json()

  if (!Array.isArray(datos.symbols)) {
    throw new Error(`Binance ${mercado} exchangeInfo no incluye symbols`)
  }

  return new Map(
    datos.symbols
      .filter(
        (item) =>
          typeof item.symbol === 'string' && typeof item.status === 'string',
      )
      .map((item) => [item.symbol, item.status]),
  )
}

const [estadosSpot, estadosFuturos] = await Promise.all([
  obtenerEstados('https://api.binance.com/api/v3/exchangeInfo', 'Spot'),
  obtenerEstados('https://fapi.binance.com/fapi/v1/exchangeInfo', 'Futuros'),
])

const errores = []

for (const activo of activos) {
  const spot = estadosSpot.get(activo.simbolo)
  const futuros = estadosFuturos.get(activo.simbolo)

  if (spot !== 'TRADING') {
    errores.push(`${activo.simbolo}: Spot=${spot ?? 'ausente'} (se requiere TRADING)`)
  }

  if (activo.apalancable && futuros !== 'TRADING') {
    errores.push(
      `${activo.simbolo}: Futuros=${futuros ?? 'ausente'} (se requiere TRADING para apalancamiento)`,
    )
  }
}

if (errores.length > 0) {
  console.error('Verificación de símbolos fallida:')
  for (const error of errores) console.error(`- ${error}`)
  process.exitCode = 1
} else {
  console.log(
    `Verificación correcta: ${activos.length} símbolos Spot y ${activos.filter((activo) => activo.apalancable).length} en futuros están en TRADING.`,
  )
  for (const activo of activos) {
    console.log(
      `- ${activo.simbolo}: Spot TRADING${activo.apalancable ? ', Futuros TRADING' : ', sin apalancamiento'}`,
    )
  }
}

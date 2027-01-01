import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ACTIVOS } from '../data/activos'
import { ContextoAuth } from '../data/contextoAuth'
import { ContextoCartera } from '../data/contextoCartera'
import type { CarteraApp } from '../data/contextoCartera'
import { ContextoMercado } from '../data/contextoMercado'
import { ContextoReloj } from '../data/contextoReloj'
import { crearEstadoCarteraInicial } from '../data/carteraUnificada'
import type { EstadoAuth } from '../data/useAuth'
import type { PreciosPorActivo } from '../data/tipos'
import { Historial } from './Historial'
import { Operar } from './Operar'
import { PantallaMercado } from './PantallaMercado'
import { ResumenCartera } from './ResumenCartera'

const precios: PreciosPorActivo = {
  BTCUSDT: {
    precio: 50_000,
    cambio24h: 2.4,
    actualizadoEn: 1000,
    estado: 'conectado',
    intentosReconexion: 0,
  },
  ETHUSDT: {
    precio: 2500,
    cambio24h: -1.2,
    actualizadoEn: 1000,
    estado: 'conectado',
    intentosReconexion: 0,
  },
  SOLUSDT: {
    precio: 150,
    cambio24h: 0.4,
    actualizadoEn: 1000,
    estado: 'conectado',
    intentosReconexion: 0,
  },
  BNBUSDT: {
    precio: 600,
    cambio24h: 0,
    actualizadoEn: 1000,
    estado: 'conectado',
    intentosReconexion: 0,
  },
  ADAUSDT: { precio: 0.5, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
  DOTUSDT: { precio: 5, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
  DOGEUSDT: { precio: 0.1, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
  POLUSDT: { precio: 0.8, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
  PAXGUSDT: { precio: 2000, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
}

const authLocal: EstadoAuth = {
  configurado: false,
  cargando: false,
  usuario: null,
  iniciarSesion: async () => ({ ok: false, error: 'No configurado' }),
  registrarse: async () => ({ ok: false, error: 'No configurado' }),
  cerrarSesion: async () => ({ ok: true }),
}

function crearAuthConfigurado(
  sobreescritura: Partial<EstadoAuth> = {},
): EstadoAuth {
  return {
    configurado: true,
    cargando: false,
    usuario: null,
    iniciarSesion: async () => ({ ok: true }),
    registrarse: async () => ({ ok: true }),
    cerrarSesion: async () => ({ ok: true }),
    ...sobreescritura,
  }
}

function crearContextoBase(
  sobreescritura: Partial<CarteraApp> = {},
): CarteraApp {
  return {
    estado: crearEstadoCarteraInicial(),
    modoSincronizacion: 'local',
    cargandoCartera: false,
    guardando: false,
    resultadoIncierto: false,
    avisoSincronizacion: null,
    migracionPendiente: null,
    limpiarAvisoSincronizacion: () => undefined,
    confirmarSubirLocal: async () => false,
    confirmarEmpezarNueva: async () => false,
    recargarCartera: async () => undefined,
    limpiarSesion: () => undefined,
    comprar: async () => ({ ok: false, error: 'PRECIO_INVALIDO' }),
    vender: async () => ({ ok: false, error: 'PRECIO_INVALIDO' }),
    abrir: async () => ({ ok: false, error: 'PRECIO_INVALIDO' }),
    cerrar: async () => ({ ok: false, error: 'POSICION_NO_ENCONTRADA' }),
    cerrarParcial: async () => ({ ok: false, error: 'POSICION_NO_ENCONTRADA' }),
    liquidarPorMark: async () => ({ estado: 'procesada', liquidadas: [] }),
    ...sobreescritura,
  }
}

function ConMercado({
  children,
  spot = precios,
  mark = precios,
  ahora = 2000,
}: {
  children: ReactNode
  spot?: PreciosPorActivo
  mark?: PreciosPorActivo
  ahora?: number
}) {
  return (
    <ContextoMercado.Provider value={{ spot, mark }}>
      <ContextoReloj.Provider value={ahora}>{children}</ContextoReloj.Provider>
    </ContextoMercado.Provider>
  )
}

function ConCartera({
  children,
  auth = authLocal,
  cartera = crearContextoBase(),
  spot = precios,
  mark = precios,
  ahora = 2000,
}: {
  children: ReactNode
  auth?: EstadoAuth
  cartera?: CarteraApp | null
  spot?: PreciosPorActivo
  mark?: PreciosPorActivo
  ahora?: number
}) {
  const contenido =
    cartera === null ? (
      children
    ) : (
      <ContextoCartera.Provider value={cartera}>
        {children}
      </ContextoCartera.Provider>
    )

  return (
    <ContextoAuth.Provider value={auth}>
      <ConMercado spot={spot} mark={mark} ahora={ahora}>
        {contenido}
      </ConMercado>
    </ContextoAuth.Provider>
  )
}

describe('pantallas multi-activo', () => {
  it('muestra Mercados sin sesión ni cartera con el catálogo y el cambio de 24 horas', () => {
    const html = renderToStaticMarkup(
      <ConMercado>
        <PantallaMercado />
      </ConMercado>,
    )

    for (const activo of ACTIVOS) expect(html).toContain(activo.codigo)
    expect(html).toContain('+2,40 %')
    expect(html).toContain('-1,20 %')
    expect(html).toContain('Mark price')
    expect(html).not.toContain('Precios de demostración en vivo')
  })

  it('muestra saldo y posiciones sin listar activos que aún no tiene', () => {
    const html = renderToStaticMarkup(
      <ConCartera>
        <ResumenCartera />
      </ConCartera>,
    )

    expect(html).toContain('Valor total')
    expect(html).toContain('200,00')
    expect(html).toContain('Saldo disponible')
    expect(html).toContain('PnL no realizado')
    expect(html).toContain('Distribución por activo')
    expect(html).not.toContain('ACTIVO_SIN_TENENCIA')
    expect(html).toContain('Posiciones abiertas')
    const filas = html.match(/<ul class="allocation-list">([\s\S]*?)<\/ul>/)?.[1]
    expect(filas).toContain('Saldo')
    expect(filas).not.toContain('BTC')
    expect(filas).not.toContain('ETH')
  })

  it('añade a la distribución solo los activos Spot que están en la cartera', () => {
    const inicial = crearEstadoCarteraInicial()
    const estado = {
      ...inicial,
      cartera: {
        saldo: 399.95,
        activos: [{ simbolo: 'BTCUSDT', cantidad: 0.002, costoTotal: 100.05 }],
      },
    }
    const html = renderToStaticMarkup(
      <ConCartera cartera={crearContextoBase({ estado })}>
        <ResumenCartera />
      </ConCartera>,
    )
    const filas = html.match(/<ul class="allocation-list">([\s\S]*?)<\/ul>/)?.[1]

    expect(filas).toContain('Saldo')
    expect(filas).toContain('BTC')
    expect(filas).not.toContain('ETH')
    expect(filas).not.toContain('SOL')
  })

  it('selecciona el activo del gráfico y de los formularios en Operar', () => {
    const html = renderToStaticMarkup(
      <ConCartera>
        <Operar simbolo="ETHUSDT" />
      </ConCartera>,
    )
    const encabezado = html.match(
      /<header class="screen-heading operating-heading">([\s\S]*?)<\/header>/,
    )?.[1]

    expect(html).toContain('ETH/USDT')
    expect(html).toContain('id="operar-chart-title"')
    expect(html).toContain('Precio spot:')
    expect(html).toContain('Mark price:')
    expect(html).toContain('>Comprar ETH</h3>')
    expect(html).toContain('>Vender ETH</h3>')
    expect(html).toContain('Cantidad en ETH')
    expect(html).toContain('Spot')
    expect(html).toContain('Apalancamiento')
    expect(html).toContain('Modo local: las simulaciones se guardan solo en este navegador.')
    expect(html).toContain('href="/operar/btcusdt"')
    expect(encabezado).toContain('<h1>Operar</h1>')
    expect(encabezado).toContain('class="asset-picker"')
    expect(encabezado!.indexOf('<h1>')).toBeLessThan(
      encabezado!.indexOf('class="asset-picker"'),
    )
  })

  it('mantiene el gráfico público de Operar y pide sesión para los formularios', () => {
    const html = renderToStaticMarkup(
      <ConCartera auth={crearAuthConfigurado()} cartera={null}>
        <Operar simbolo="ETHUSDT" />
      </ConCartera>,
    )

    expect(html).toContain('ETH/USDT')
    expect(html).toContain('Precio spot:')
    expect(html).toContain('Elige un activo, consulta su gráfico y')
    expect(html).toContain('comienza')
    expect(html).not.toContain('Confirmar compra')
    expect(html).not.toContain('Modo local de desarrollo')
  })

  it('muestra comprobación de sesión en Operar sin adelantar formularios privados', () => {
    const html = renderToStaticMarkup(
      <ConCartera
        auth={crearAuthConfigurado({ cargando: true })}
        cartera={null}
      >
        <Operar simbolo="ETHUSDT" />
      </ConCartera>,
    )

    expect(html).toContain('Comprobando tu sesión…')
    expect(html).toContain('Precio spot:')
    expect(html).not.toContain('Confirmar compra')
  })

  it('ofrece filtros para el historial unificado', () => {
    const html = renderToStaticMarkup(
      <ConCartera>
        <Historial />
      </ConCartera>,
    )

    expect(html).toContain('Todos los movimientos')
    expect(html).toContain('Todos los activos')
    expect(html).toContain('Apalancamiento')
  })

  it('oculta el precio spot desactualizado en el subtítulo del gráfico en Operar', () => {
    const html = renderToStaticMarkup(
      <ConCartera auth={authLocal} ahora={20_000}>
        <Operar simbolo="ETHUSDT" />
      </ConCartera>,
    )

    expect(html).toContain('Precio spot: —')
  })

  it('formatea las cantidades de operaciones spot en Historial', () => {
    const html = renderToStaticMarkup(
      <ConCartera
        cartera={crearContextoBase({
          estado: {
            cartera: { saldo: 9000, activos: [] },
            posiciones: [],
            operaciones: [
              {
                tipo: 'compra',
                simbolo: 'BTCUSDT',
                timestamp: 1000,
                precio: 50_000,
                monto: 1000,
                cantidad: 0.012345678912345,
                comision: 0.5,
                totalPagado: 1000.5,
              },
            ],
            operacionesApalancadas: [],
          },
        })}
      >
        <Historial />
      </ConCartera>,
    )

    expect(html).not.toContain('0.012345678912345')
    expect(html).toContain('BTC')
  })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ACTIVOS } from '../data/activos'
import { ContextoCartera } from '../data/contextoCartera'
import type { CarteraApp } from '../data/contextoCartera'
import { crearEstadoCarteraInicial } from '../data/carteraUnificada'
import type { EstadoAuth } from '../data/useAuth'
import { useCartera } from '../data/useCartera'
import type { PreciosPorActivo } from '../data/tipos'
import { Historial } from './Historial'
import { Inicio } from './Inicio'
import { Operar } from './Operar'
import { PantallaMercado } from './PantallaMercado'

const precios: PreciosPorActivo = {
  BTCUSDT: { precio: 50_000, cambio24h: 2.4, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
  ETHUSDT: { precio: 2500, cambio24h: -1.2, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
  SOLUSDT: { precio: 150, cambio24h: 0.4, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
  BNBUSDT: { precio: 600, cambio24h: 0, actualizadoEn: 1000, estado: 'conectado', intentosReconexion: 0 },
}

const authLocal: EstadoAuth = {
  configurado: false,
  cargando: false,
  usuario: null,
  iniciarSesion: async () => ({ ok: false, error: 'No configurado' }),
  registrarse: async () => ({ ok: false, error: 'No configurado' }),
  cerrarSesion: async () => ({ ok: true }),
}

function crearContextoBase(sobreescritura: Partial<CarteraApp> = {}): CarteraApp {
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
    reiniciar: async () => ({ ok: true, valor: undefined }),
    auth: authLocal,
    spot: precios,
    mark: precios,
    ahora: 2000,
    ...sobreescritura,
  }
}

function ConCartera({ children }: { children: React.ReactNode }) {
  const cartera = useCartera()
  return (
    <ContextoCartera.Provider
      value={{ ...cartera, auth: authLocal, spot: precios, mark: precios, ahora: 2000 }}
    >
      {children}
    </ContextoCartera.Provider>
  )
}

describe('pantallas multi-activo', () => {
  it('muestra en Mercados los cuatro activos y el cambio porcentual de 24 horas', () => {
    const html = renderToStaticMarkup(
      <ConCartera><PantallaMercado onOperar={() => undefined} /></ConCartera>,
    )

    for (const activo of ACTIVOS) expect(html).toContain(activo.codigo)
    expect(html).toContain('+2,40 %')
    expect(html).toContain('-1,20 %')
    expect(html).toContain('Mark price')
    expect(html).not.toContain('Precios de demostración en vivo')
  })

  it('muestra distribución completa y posiciones en Inicio', () => {
    const html = renderToStaticMarkup(<ConCartera><Inicio /></ConCartera>)

    expect(html).toContain('Valor total')
    expect(html).toContain('Distribución por activo')
    for (const activo of ACTIVOS) expect(html).toContain(activo.codigo)
    expect(html).toContain('Posiciones abiertas')
  })

  it('selecciona el activo del gráfico y de los formularios en Operar', () => {
    const html = renderToStaticMarkup(
      <ConCartera><Operar simbolo="ETHUSDT" onSimbolo={() => undefined} /></ConCartera>,
    )

    expect(html).toContain('ETH/USDT')
    expect(html).toContain('Gráfico de velas de ETHUSDT spot')
    expect(html).toContain('Simular compra de ETH')
    expect(html).toContain('Cantidad en ETH')
    expect(html).toContain('Spot')
    expect(html).toContain('Apalancamiento')
  })

  it('ofrece filtros para el historial unificado', () => {
    const html = renderToStaticMarkup(<ConCartera><Historial /></ConCartera>)

    expect(html).toContain('Todos los movimientos')
    expect(html).toContain('Todos los activos')
    expect(html).toContain('Apalancamiento')
  })

  it('oculta el precio spot desactualizado en el subtítulo del gráfico en Operar', () => {
    const html = renderToStaticMarkup(
      <ContextoCartera.Provider value={crearContextoBase({ ahora: 20_000 })}>
        <Operar simbolo="ETHUSDT" onSimbolo={() => undefined} />
      </ContextoCartera.Provider>,
    )

    expect(html).toContain('Precio spot: —')
  })

  it('formatea las cantidades de operaciones spot en Historial', () => {
    const html = renderToStaticMarkup(
      <ContextoCartera.Provider
        value={crearContextoBase({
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
      </ContextoCartera.Provider>,
    )

    expect(html).not.toContain('0.012345678912345')
    expect(html).toContain('BTC')
  })
})

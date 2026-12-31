import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ContextoAuth } from '../data/contextoAuth'
import { ContextoCartera } from '../data/contextoCartera'
import type { CarteraApp } from '../data/contextoCartera'
import { ContextoMercado } from '../data/contextoMercado'
import { ContextoReloj } from '../data/contextoReloj'
import { crearEstadoCarteraInicial } from '../data/carteraUnificada'
import type { EstadoAuth } from '../data/useAuth'
import type { PrecioEnVivo, PreciosPorActivo } from '../data/tipos'
import { Operar } from './Operar'
import { PantallaCartera } from './PantallaCartera'
import { ResumenCartera } from './ResumenCartera'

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

const spotConectado: PrecioEnVivo = {
  precio: 50_000,
  actualizadoEn: 1000,
  estado: 'conectado',
  intentosReconexion: 0,
}

const markConectado: PrecioEnVivo = {
  precio: 50_100,
  actualizadoEn: 1000,
  estado: 'conectado',
  intentosReconexion: 0,
}

function preciosParaTodos(precio: PrecioEnVivo): PreciosPorActivo {
  return {
    BTCUSDT: precio,
    ETHUSDT: precio,
    SOLUSDT: precio,
    BNBUSDT: precio,
    ADAUSDT: precio,
    DOTUSDT: precio,
    DOGEUSDT: precio,
    POLUSDT: precio,
    PAXGUSDT: precio,
  }
}

function crearContextoCartera(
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
    reiniciar: async () => ({ ok: true, valor: undefined }),
    ...sobreescritura,
  }
}

function ConContextos({
  children,
  auth = authLocal,
  cartera = crearContextoCartera(),
}: {
  children: ReactNode
  auth?: EstadoAuth
  cartera?: CarteraApp | null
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
      <ContextoMercado.Provider
        value={{
          spot: preciosParaTodos(spotConectado),
          mark: preciosParaTodos(markConectado),
        }}
      >
        <ContextoReloj.Provider value={2000}>
          {contenido}
        </ContextoReloj.Provider>
      </ContextoMercado.Provider>
    </ContextoAuth.Provider>
  )
}

describe('Operar y Cartera', () => {
  it('muestra en Operar los selectores de unidad, Máximo y Vender todo con los formatos iniciales', () => {
    const html = renderToStaticMarkup(
      <ConContextos>
        <Operar simbolo="BTCUSDT" />
      </ConContextos>,
    )

    expect(html).toContain('Unidad para comprar')
    expect(html).toContain('Unidad para vender')
    expect(html).toContain('>Máximo</button>')
    expect(html).toContain('>Vender todo</button>')
    expect(html).toContain('Monto en USDT')
    expect(html).toContain('Cantidad en BTC')
    expect(html).toContain('0,00000000')
  })

  it('incluye las pestañas Spot y Apalancamiento en Operar y el resumen unificado en Cartera', () => {
    const htmlOperar = renderToStaticMarkup(
      <ConContextos>
        <Operar simbolo="BTCUSDT" />
      </ConContextos>,
    )

    expect(htmlOperar).toContain('role="tablist"')
    expect(htmlOperar).toContain('>Spot</button>')
    expect(htmlOperar).toContain('>Apalancamiento</button>')
    expect(htmlOperar).toContain('aria-selected="true"')
    expect(htmlOperar).toContain('Simular compra de BTC')
    expect(htmlOperar).toContain('Confirmar simulación')

    const htmlResumen = renderToStaticMarkup(
      <ConContextos>
        <ResumenCartera />
      </ConContextos>,
    )

    expect(htmlResumen).toContain('Resumen de la cartera')
    expect(htmlResumen).toContain('Valor total')
    expect(htmlResumen).toContain('Saldo disponible')
    expect(htmlResumen).toContain('10.000,00')
    expect(htmlResumen).toContain('Valor Spot')
    expect(htmlResumen).toContain('Valor apalancado')
    expect(htmlResumen).toContain('PnL no realizado')
    expect(htmlResumen).toContain('Distribución por activo')
    expect(htmlResumen).toContain('Reiniciar cartera')
    expect(htmlResumen).not.toContain('Ganancia / pérdida no realizada')
    expect(htmlResumen).not.toContain('PnL de las posiciones')
  })

  it('protege Cartera sin sesión y muestra el modo local explícito cuando falta Supabase', () => {
    const sinSesion = renderToStaticMarkup(
      <ConContextos auth={crearAuthConfigurado()} cartera={null}>
        <PantallaCartera seccion="resumen" />
      </ConContextos>,
    )

    expect(sinSesion).toContain('Ingresa a tu cartera privada')
    expect(sinSesion).toContain('Inicia sesión para ver o seguir tu cartera')
    expect(sinSesion).not.toContain('Valor total')
    expect(sinSesion).not.toContain('Reiniciar cartera')

    const cargando = renderToStaticMarkup(
      <ConContextos
        auth={crearAuthConfigurado({ cargando: true })}
        cartera={null}
      >
        <PantallaCartera seccion="resumen" />
      </ConContextos>,
    )

    expect(cargando).toContain('Comprobando tu sesión…')
    expect(cargando).not.toContain('Valor total')

    const local = renderToStaticMarkup(
      <ConContextos auth={authLocal}>
        <PantallaCartera seccion="resumen" />
      </ConContextos>,
    )

    expect(local).toContain('Modo local: esta cartera se guarda solo en este navegador.')
    expect(local).toContain('Cartera')
    expect(local).toContain('Resumen')
    expect(local).toContain('Seguimiento')
    expect(local).toContain('Actividad')
    expect(local).toContain('Valor total')
  })
})

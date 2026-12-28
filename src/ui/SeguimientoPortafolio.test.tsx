import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { traducir } from '../i18n'
import type { EstadoAuth } from '../data/useAuth'
import type { EstadoPortafolioSeguimiento } from '../data/usePortafolioSeguimiento'
import type { PreciosPorActivo } from '../data/tipos'
import { ContextoIdioma } from './contextoIdioma'
import { PanelCarteraSeguimiento } from './PanelCarteraSeguimiento'
import { PanelEscenariosCfd } from './PanelEscenariosCfd'

const auth: EstadoAuth = {
  configurado: true,
  cargando: false,
  usuario: null,
  iniciarSesion: async () => ({ ok: false, error: '' }),
  registrarse: async () => ({ ok: false, error: '' }),
  cerrarSesion: async () => ({ ok: true }),
}

const precios: PreciosPorActivo = {
  BTCUSDT: { precio: 50_000, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
  ETHUSDT: { precio: 2500, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
  SOLUSDT: { precio: 150, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
  BNBUSDT: { precio: 600, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
  ADAUSDT: { precio: 0.5, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
  DOTUSDT: { precio: 5, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
  DOGEUSDT: { precio: 0.1, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
  MATICUSDT: { precio: 0.8, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
  DOTCOM: { precio: 150, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
  ORO: { precio: 2000, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
  PETRO: { precio: 80, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
}

const seguimiento: EstadoPortafolioSeguimiento = {
  datos: { portafolios: [], escenarios: [] },
  cargando: false,
  guardando: false,
  error: null,
  recargar: async () => undefined,
  crearPortafolio: async () => ({ ok: false, error: 'NO_AUTENTICADO' }),
  guardarActivo: async () => ({ ok: false, error: 'NO_AUTENTICADO' }),
  eliminarActivo: async () => ({ ok: false, error: 'NO_AUTENTICADO' }),
  guardarEscenario: async () => ({ ok: false, error: 'NO_AUTENTICADO' }),
  eliminarEscenario: async () => ({ ok: false, error: 'NO_AUTENTICADO' }),
}

describe('integración visual de seguimiento y proyección', () => {
  it('separa cartera declarada y escenarios hipotéticos del acceso a simulación guardada', () => {
    const html = renderToStaticMarkup(
      createElement(
        ContextoIdioma.Provider,
        {
          value: {
            idioma: 'es',
            cambiarIdioma: () => undefined,
            t: (clave, parametros) => traducir(clave, 'es', parametros),
          },
        },
        createElement(
          'div',
          null,
          createElement(PanelCarteraSeguimiento, {
            auth,
            spot: precios,
            ahora: 100_000,
            seguimiento,
          }),
          createElement(PanelEscenariosCfd, {
            auth,
            spot: precios,
            ahora: 100_000,
            seguimiento,
          }),
        ),
      ),
    )

    expect(html).toContain('Cartera de seguimiento')
    expect(html).toContain('Escenarios hipotéticos CFD')
    expect(html).toContain('no es una predicción')
    expect(html).toContain('Inicia sesión para guardar y cargar tu cartera de seguimiento.')
    expect(html).toContain('Referencia Binance Spot: 50.000,00 USDT')
    expect(html).not.toContain('Valor total de la cartera')
  })

  it('traduce los nuevos rótulos del flujo en portugués brasileño', () => {
    expect(traducir('Cartera de seguimiento', 'pt-BR')).toBe('Carteira de acompanhamento')
    expect(traducir('Escenarios hipotéticos CFD', 'pt-BR')).toBe('Cenários hipotéticos de CFD')
    expect(traducir('No es una predicción', 'pt-BR')).toBe('Não é uma previsão')
    const html = renderToStaticMarkup(
      createElement(
        ContextoIdioma.Provider,
        {
          value: {
            idioma: 'pt-BR',
            cambiarIdioma: () => undefined,
            t: (clave, parametros) => traducir(clave, 'pt-BR', parametros),
          },
        },
        createElement(PanelCarteraSeguimiento, {
          auth,
          spot: precios,
          ahora: 100_000,
          seguimiento,
        }),
      ),
    )
    expect(html).toContain('Carteira de acompanhamento')
    expect(html).toContain('Entre para salvar e carregar sua carteira de acompanhamento.')
  })
})

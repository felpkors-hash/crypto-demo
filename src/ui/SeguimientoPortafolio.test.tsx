import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { fireEvent, render } from '@testing-library/react'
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
  POLUSDT: { precio: 0.8, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
  PAXGUSDT: { precio: 2000, actualizadoEn: 100_000, estado: 'conectado', intentosReconexion: 0 },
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

  it('marca el nombre de la cartera y anuncia el error al intentar crearla vacía', () => {
    const { container } = render(
      createElement(
        ContextoIdioma.Provider,
        {
          value: {
            idioma: 'es',
            cambiarIdioma: () => undefined,
            t: (clave, parametros) => traducir(clave, 'es', parametros),
          },
        },
        createElement(PanelCarteraSeguimiento, {
          auth: {
            ...auth,
            usuario: { id: 'user-1', email: 'ana@ejemplo.com' } as NonNullable<
              EstadoAuth['usuario']
            >,
          },
          spot: precios,
          ahora: 100_000,
          seguimiento,
        }),
      ),
    )

    const form = container.querySelector('form')
    if (form === null) throw new Error('No se encontró el formulario de cartera')
    fireEvent.submit(form)

    const nombre = container.querySelector<HTMLInputElement>(
      'input[aria-describedby="seguimiento-nombre-error"]',
    )
    expect(nombre?.getAttribute('required')).not.toBeNull()
    expect(nombre?.getAttribute('aria-invalid')).toBe('true')
    expect(container.querySelector('.formulario-error')?.textContent).toBe(
      'Este campo es obligatorio.',
    )
    expect(container.querySelector('[aria-live="assertive"]')?.textContent).toContain(
      'Revisa los campos marcados e inténtalo de nuevo.',
    )
  })

  it('expone el precio ausente y la falta de sesión en escenarios sin nombres técnicos', () => {
    const preciosAusentes = Object.fromEntries(
      Object.keys(precios).map((simbolo) => [
        simbolo,
        { ...precios[simbolo as keyof PreciosPorActivo], precio: null, actualizadoEn: null },
      ]),
    ) as PreciosPorActivo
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
        createElement(PanelEscenariosCfd, {
          auth,
          spot: preciosAusentes,
          ahora: 100_000,
          seguimiento,
        }),
      ),
    )

    expect(html).toContain('Puedes preparar una proyección aquí; inicia sesión')
    expect(html).toContain('Precio de referencia de Binance Spot no disponible')
    expect(html).toContain('>Guardar</button>')
    expect(html).not.toContain('Guardar escenario hipotético')
    expect(html).not.toContain('Supabase')
  })
})

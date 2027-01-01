import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('navegación de la aplicación', () => {
  it('muestra la marca en la cabecera y un control lateral de menú accesible', () => {
    const html = renderToStaticMarkup(<App />)

    expect(html).toContain('class="app-brand app-topbar__brand"')
    expect(html).toContain('aria-label="Menú"')
    expect(html).toContain('class="app-sidebar__hamburger"')
    expect(html).not.toContain('app-brand__mark')
    expect(html).not.toContain('app-sidebar__status')
  })

  it('ofrece cinco destinos en navegación de escritorio y móvil', () => {
    const html = renderToStaticMarkup(<App />)

    expect(html.match(/class="app-navigation__link/g)).toHaveLength(5)
    expect(html.match(/class="mobile-navigation__item/g)).toHaveLength(5)
    for (const etiqueta of [
      'Mercados',
      'Operar',
      'Cartera',
      'Herramientas',
      'Perfil',
    ]) {
      expect(html).toContain(`>${etiqueta}</a>`)
    }
    expect(html).not.toContain('>Inicio</a>')
    expect(html).not.toContain('>Historial</a>')
    expect(html).not.toContain('demo-notice')
  })

  it('ubica los enlaces legales en el pie de página', () => {
    const html = renderToStaticMarkup(<App />)

    expect(html).toContain('class="app-footer"')
    expect(html).not.toContain('class="app-footer__disclaimer"')
    expect(html).toContain('href="/informacion"')
    expect(html).toContain('href="/informacion/privacidad"')
    expect(html).toContain('href="/informacion/terminos"')
    expect(html).toContain('>How it works</a>')
    expect(html).toContain('>Privacy Policy</a>')
    expect(html).toContain('>Terms of Use</a>')
  })
})

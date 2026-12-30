import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('navegación de la aplicación', () => {
  it('ofrece cuatro destinos en navegación de escritorio y móvil', () => {
    const html = renderToStaticMarkup(<App />)

    expect(html.match(/class="app-navigation__link/g)).toHaveLength(4)
    expect(html.match(/class="mobile-navigation__item/g)).toHaveLength(4)
    for (const etiqueta of ['Mercados', 'Simular', 'Cartera', 'Herramientas']) {
      expect(html).toContain(`>${etiqueta}</a>`)
    }
    expect(html).not.toContain('>Inicio</a>')
    expect(html).not.toContain('>Historial</a>')
    expect(html).not.toContain('demo-notice')
  })

  it('ubica Cómo funciona y los enlaces legales en el pie de página', () => {
    const html = renderToStaticMarkup(<App />)

    expect(html).toContain('class="app-footer"')
    expect(html).toContain('class="app-footer__disclaimer"')
    expect(html).toContain('href="/informacion"')
    expect(html).toContain('href="/informacion/privacidad"')
    expect(html).toContain('href="/informacion/terminos"')
    expect(html.match(/Cómo funciona/g)).toHaveLength(1)
  })
})

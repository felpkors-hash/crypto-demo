import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('navegación de la aplicación', () => {
  it('ofrece Cómo funciona en navegación de escritorio y móvil', () => {
    const html = renderToStaticMarkup(<App />)

    expect(html.match(/Cómo funciona/g)).toHaveLength(2)
    expect(html).toContain('app-navigation__link')
    expect(html).toContain('mobile-navigation__item')
  })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import App, { MarcoAplicacion } from './App'

describe('navegación de la aplicación', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/')
  })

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

  it('inicia el lateral plegado en Perfil y limita ese menú al enlace Perfil', () => {
    window.history.pushState(null, '', '/perfil')
    const html = renderToStaticMarkup(<App />)
    const navegacionLateral = html.match(
      /<nav id="app-navigation"[\s\S]*?<\/nav>/,
    )?.[0]

    expect(html).toContain('class="app-shell app-shell--nav-collapsed"')
    expect(html).toContain('aria-expanded="false"')
    expect(navegacionLateral).toContain('hidden=""')
    expect(navegacionLateral?.match(/class="app-navigation__link/g)).toHaveLength(1)
    expect(navegacionLateral).toContain('>Perfil</a>')
    expect(html.match(/class="mobile-navigation__item/g)).toHaveLength(5)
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

  it('pliega al entrar a Perfil y restablece el lateral al salir', () => {
    const { container, rerender } = render(
      <MarcoAplicacion ruta={{ nombre: 'mercados' }}>
        <div />
      </MarcoAplicacion>,
    )
    const boton = () => container.querySelector('.app-sidebar__toggle')
    const enlaces = () => container.querySelectorAll('.app-navigation__link')

    expect(boton()?.getAttribute('aria-expanded')).toBe('true')
    expect(enlaces()).toHaveLength(5)
    fireEvent.click(boton() as HTMLButtonElement)
    expect(boton()?.getAttribute('aria-expanded')).toBe('false')

    rerender(
      <MarcoAplicacion ruta={{ nombre: 'perfil' }}>
        <div />
      </MarcoAplicacion>,
    )
    expect(
      container.querySelector('.app-shell')?.classList.contains(
        'app-shell--nav-collapsed',
      ),
    ).toBe(true)
    expect(boton()?.getAttribute('aria-expanded')).toBe('false')
    expect(enlaces()).toHaveLength(1)

    rerender(
      <MarcoAplicacion ruta={{ nombre: 'mercados' }}>
        <div />
      </MarcoAplicacion>,
    )
    expect(
      container.querySelector('.app-shell')?.classList.contains(
        'app-shell--nav-collapsed',
      ),
    ).toBe(false)
    expect(boton()?.getAttribute('aria-expanded')).toBe('true')
    expect(enlaces()).toHaveLength(5)
  })
})

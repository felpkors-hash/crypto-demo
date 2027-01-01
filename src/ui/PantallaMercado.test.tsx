import { fireEvent, render, within } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { ACTIVOS } from '../data/activos'
import { ContextoMercado } from '../data/contextoMercado'
import { ContextoReloj } from '../data/contextoReloj'
import type { PreciosPorActivo } from '../data/tipos'
import { PantallaMercado } from './PantallaMercado'

vi.mock('../data/useVelas', () => ({
  useVelas: () => ({
    velas: [],
    estadoCarga: 'cargando',
    error: null,
    estadoConexion: 'conectando',
    intentosReconexion: 0,
    reintentar: () => undefined,
  }),
}))

function crearPrecios(
  precio: number | null,
  cambio24h: number | null = 1.5,
): PreciosPorActivo {
  const precios = {} as PreciosPorActivo
  for (const activo of ACTIVOS) {
    precios[activo.simbolo] = {
      precio,
      cambio24h,
      actualizadoEn: precio === null ? null : 1_000,
      estado: 'conectado',
      intentosReconexion: 0,
    }
  }
  return precios
}

function renderMercado(
  spot: PreciosPorActivo = crearPrecios(100),
  mark: PreciosPorActivo = crearPrecios(null, null),
) {
  return render(
    <ContextoMercado.Provider value={{ spot, mark }}>
      <ContextoReloj.Provider value={2_000}>
        <PantallaMercado />
      </ContextoReloj.Provider>
    </ContextoMercado.Provider>,
  )
}

describe('PantallaMercado', () => {
  it('muestra solo los sectores presentes en el catálogo', () => {
    const html = renderToStaticMarkup(
      <ContextoMercado.Provider
        value={{ spot: crearPrecios(100), mark: crearPrecios(null, null) }}
      >
        <ContextoReloj.Provider value={2_000}>
          <PantallaMercado />
        </ContextoReloj.Provider>
      </ContextoMercado.Provider>,
    )

    expect(html).toContain('Todos los mercados')
    expect(html).toContain('Criptomonedas')
    expect(html).toContain('Materias primas')
    expect(html).not.toContain('Índices')
    expect(html).toContain('PAXG')
    expect(html).toContain('Oro tokenizado (PAXG)')
    expect(html).toContain('>Abrir posición</a>')
    expect(html).not.toContain('>Simular</a>')
  })

  it('ofrece comprar para cada activo y deshabilita vender sin tenencia', () => {
    const { container } = renderMercado()
    const consultas = within(container)
    const compras = consultas.getAllByRole('link', { name: 'Comprar' })
    const ventas = consultas.getAllByRole('button', { name: 'Vender' })

    expect(compras).toHaveLength(ACTIVOS.length)
    expect(compras[0].getAttribute('href')).toBe(
      '/operar/btcusdt?accion=comprar',
    )
    expect(ventas).toHaveLength(ACTIVOS.length)
    expect(ventas.every((boton) => (boton as HTMLButtonElement).disabled)).toBe(
      true,
    )
  })

  it('muestra Mark price solo desde el feed de futuros, nunca copia Spot', () => {
    const spot = crearPrecios(100)
    const mark = crearPrecios(null, null)
    spot['ETHUSDT'] = { ...spot['ETHUSDT'], precio: 200 }
    mark['BTCUSDT'] = {
      ...mark['BTCUSDT'],
      precio: 123.45,
      actualizadoEn: 1_000,
    }

    const html = renderToStaticMarkup(
      <ContextoMercado.Provider value={{ spot, mark }}>
        <ContextoReloj.Provider value={2_000}>
          <PantallaMercado />
        </ContextoReloj.Provider>
      </ContextoMercado.Provider>,
    )
    const marks = [...html.matchAll(/class="market-row__mark"[^>]*>([^<]+)<\/span>/g)]
      .map((resultado) => resultado[1])

    expect(marks[0]).toBe('123,45 USDT')
    expect(marks[1]).toBe('—')
    expect(html).toContain('+1,50 %')
  })

  it('mantiene los filtros por sector y el buscador', () => {
    const { container } = renderMercado()
    const consultas = within(container)
    const tabla = container.querySelector('.markets-list')
    const botonBusqueda = consultas.getByRole('button', { name: 'Buscar activo' })

    expect(botonBusqueda.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(botonBusqueda)
    expect(botonBusqueda.getAttribute('aria-expanded')).toBe('true')

    fireEvent.click(consultas.getByRole('button', { name: 'Materias primas' }))
    expect(tabla?.textContent).toContain('PAXG')
    expect(tabla?.textContent).not.toContain('BTC')

    fireEvent.click(consultas.getByRole('button', { name: 'Todos los mercados' }))
    fireEvent.change(consultas.getByRole('searchbox'), {
      target: { value: 'POL' },
    })
    expect(tabla?.textContent).toContain('POL')
    expect(tabla?.textContent).not.toContain('PAXG')

    fireEvent.click(botonBusqueda)
    expect(botonBusqueda.getAttribute('aria-expanded')).toBe('false')
    expect(tabla?.textContent).toContain('POL')

    fireEvent.click(botonBusqueda)
    expect((consultas.getByRole('searchbox') as HTMLInputElement).value).toBe('POL')
  })

  it('filtra la tabla por activos en alza o en baja', () => {
    const spot = crearPrecios(100, 1.5)
    spot.BTCUSDT = { ...spot.BTCUSDT, cambio24h: -2.1 }
    const { container } = renderMercado(spot)
    const consultas = within(container)
    const tabla = container.querySelector('.markets-list')

    fireEvent.click(consultas.getByRole('button', { name: 'En baja' }))
    expect(tabla?.textContent).toContain('BTC')
    expect(tabla?.textContent).not.toContain('ETH')

    fireEvent.click(consultas.getByRole('button', { name: 'En alza' }))
    expect(tabla?.textContent).not.toContain('BTC')
    expect(tabla?.textContent).toContain('ETH')
  })

  it('cierra la búsqueda con Escape y devuelve el foco a la lupa', () => {
    const { container } = renderMercado()
    const consultas = within(container)
    const botonBusqueda = consultas.getByRole('button', { name: 'Buscar activo' })

    fireEvent.click(botonBusqueda)
    const campoBusqueda = consultas.getByRole('searchbox')
    expect(document.activeElement).toBe(campoBusqueda)

    fireEvent.keyDown(campoBusqueda, { key: 'Escape' })

    expect(botonBusqueda.getAttribute('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(botonBusqueda)
  })
})

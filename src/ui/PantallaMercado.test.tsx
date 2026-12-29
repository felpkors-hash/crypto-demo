import { fireEvent, render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ACTIVOS } from '../data/activos'
import { ContextoMercado } from '../data/contextoMercado'
import { ContextoReloj } from '../data/contextoReloj'
import type { PreciosPorActivo } from '../data/tipos'
import { PantallaMercado } from './PantallaMercado'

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
    const marks = [...html.matchAll(/class="market-row__mark">([^<]+)<\/span>/g)]
      .map((resultado) => resultado[1])

    expect(marks[0]).toBe('123,45 USDT')
    expect(marks[1]).toBe('—')
    expect(html).toContain('+1,50 %')
  })

  it('mantiene los filtros por sector y el buscador', () => {
    const { container } = renderMercado()

    fireEvent.click(screen.getByRole('button', { name: 'Materias primas' }))
    expect(container.textContent).toContain('PAXG')
    expect(container.textContent).not.toContain('BTC')

    fireEvent.click(screen.getByRole('button', { name: 'Todos los mercados' }))
    fireEvent.change(screen.getByRole('searchbox'), {
      target: { value: 'POL' },
    })
    expect(container.textContent).toContain('POL')
    expect(container.textContent).not.toContain('PAXG')
  })
})

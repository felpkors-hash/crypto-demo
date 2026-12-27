import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ACTIVOS } from '../data/activos'
import { ContextoCartera } from '../data/contextoCartera'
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

function ConCartera({ children }: { children: React.ReactNode }) {
  const cartera = useCartera()
  return (
    <ContextoCartera.Provider value={{ ...cartera, spot: precios, mark: precios, ahora: 2000 }}>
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
    expect(html).toContain('+2.40 %')
    expect(html).toContain('-1.20 %')
    expect(html).toContain('Mark price')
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
    expect(html).toContain('Comprar ETH')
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
})

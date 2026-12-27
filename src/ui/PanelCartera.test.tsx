import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { PrecioEnVivo } from '../data/tipos'
import { PanelCartera } from './PanelCartera'

const spotConectado: PrecioEnVivo = {
  precio: 50_000,
  actualizadoEn: 1000,
  estado: 'conectado',
  intentosReconexion: 0,
}

describe('PanelCartera', () => {
  it('muestra los selectores de unidad, Máximo y Vender todo con los formatos iniciales', () => {
    const html = renderToStaticMarkup(
      <PanelCartera spot={spotConectado} ahora={2000} />,
    )

    expect(html).toContain('Unidad para comprar')
    expect(html).toContain('Unidad para vender')
    expect(html).toContain('>Máximo</button>')
    expect(html).toContain('>Vender todo</button>')
    expect(html).toContain('Monto en USDT')
    expect(html).toContain('Cantidad en BTC')
    expect(html).toContain('10.000,00')
    expect(html).toContain('0,00000000')
  })
})

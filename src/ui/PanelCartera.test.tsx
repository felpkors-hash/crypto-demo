import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ContextoCartera } from '../data/contextoCartera'
import type { EstadoAuth } from '../data/useAuth'
import { useCartera } from '../data/useCartera'
import type { PrecioEnVivo, PreciosPorActivo } from '../data/tipos'
import { PanelCartera } from './PanelCartera'

const authLocal: EstadoAuth = {
  configurado: false,
  cargando: false,
  usuario: null,
  iniciarSesion: async () => ({ ok: false, error: 'No configurado' }),
  registrarse: async () => ({ ok: false, error: 'No configurado' }),
  cerrarSesion: async () => ({ ok: true }),
}

const spotConectado: PrecioEnVivo = {
  precio: 50_000,
  actualizadoEn: 1000,
  estado: 'conectado',
  intentosReconexion: 0,
}

const markConectado: PrecioEnVivo = {
  precio: 50_100,
  actualizadoEn: 1000,
  estado: 'conectado',
  intentosReconexion: 0,
}

function preciosParaTodos(precio: PrecioEnVivo): PreciosPorActivo {
  return {
    BTCUSDT: precio,
    ETHUSDT: precio,
    SOLUSDT: precio,
    BNBUSDT: precio,
  }
}

function PanelCarteraConContexto({
  spot,
  mark,
  ahora,
}: {
  spot: PrecioEnVivo
  mark: PrecioEnVivo
  ahora: number
}) {
  const cartera = useCartera()

  return (
    <ContextoCartera.Provider
      value={{
        ...cartera,
        auth: authLocal,
        spot: preciosParaTodos(spot),
        mark: preciosParaTodos(mark),
        ahora,
      }}
    >
      <PanelCartera />
    </ContextoCartera.Provider>
  )
}

describe('PanelCartera', () => {
  it('muestra los selectores de unidad, Máximo y Vender todo con los formatos iniciales', () => {
    const html = renderToStaticMarkup(
      <PanelCarteraConContexto
        spot={spotConectado}
        mark={markConectado}
        ahora={2000}
      />,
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

  it('incluye las pestañas Spot y Apalancamiento y el resumen unificado', () => {
    const html = renderToStaticMarkup(
      <PanelCarteraConContexto
        spot={spotConectado}
        mark={markConectado}
        ahora={2000}
      />,
    )

    expect(html).toContain('role="tablist"')
    expect(html).toContain('>Spot</button>')
    expect(html).toContain('>Apalancamiento</button>')
    expect(html).toContain('aria-selected="true"')
    expect(html).toContain('Resumen de la cartera')
    expect(html).toContain('Saldo disponible')
    expect(html).toContain('Valor de las posiciones')
    expect(html).toContain('PnL Spot')
    expect(html).toContain('PnL apalancado')
    expect(html).not.toContain('Ganancia / pérdida no realizada')
    expect(html).not.toContain('PnL de las posiciones')
    expect(html).toContain('Valor total')
    expect(html).toContain('Reiniciar cartera')
    expect(html).toContain('Simular posición apalancada')
    expect(html).toContain('Confirmar simulación')
  })
})

import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { crearEstadoCarteraInicial } from '../data/carteraUnificada'
import type { PrecioEnVivo } from '../data/tipos'
import type { UseCarteraResultado } from '../data/useCartera'
import { PanelSpot } from './PanelSpot'

const precioAusente: PrecioEnVivo = {
  precio: null,
  actualizadoEn: null,
  estado: 'conectado',
  intentosReconexion: 0,
}

const comprar: UseCarteraResultado['comprar'] = async () => ({
  ok: false,
  error: 'PRECIO_INVALIDO',
})
const vender: UseCarteraResultado['vender'] = async () => ({
  ok: false,
  error: 'PRECIO_INVALIDO',
})

describe('validación del formulario Spot', () => {
  it('enfoca el formulario solicitado desde Mercados', () => {
    const { container } = render(
      <PanelSpot
        accionInicial="vender"
        estado={crearEstadoCarteraInicial()}
        spot={precioAusente}
        ahora={1000}
        comprar={comprar}
        vender={vender}
      />,
    )

    expect(document.activeElement).toBe(
      container.querySelectorAll('.operacion')[1],
    )
  })

  it('explica el precio ausente al enviar y lo anuncia junto al campo y al final del formulario', () => {
    const { container } = render(
      <PanelSpot
        estado={crearEstadoCarteraInicial()}
        spot={precioAusente}
        ahora={1000}
        comprar={comprar}
        vender={vender}
      />,
    )
    const form = container.querySelector('form')
    if (form === null) throw new Error('No se encontró el formulario de compra')
    fireEvent.submit(form)

    const monto = container.querySelector<HTMLInputElement>(
      'input[aria-describedby$="-monto-error"]',
    )
    expect(monto?.getAttribute('required')).not.toBeNull()
    expect(monto?.getAttribute('aria-invalid')).toBe('true')
    expect(container.querySelector('.formulario-error')?.textContent).toContain(
      'Esperando el precio spot',
    )
    expect(container.querySelector('.formulario-error-general')?.textContent).toContain(
      'Esperando el precio spot',
    )
  })
})

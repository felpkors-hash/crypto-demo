import { describe, expect, it, vi } from 'vitest'
import { registrarEventosReconexion } from './useConexionWebSocket'

describe('eventos de reconexión WebSocket', () => {
  it('reconecta al volver la conexión o una pestaña visible y limpia sus listeners', () => {
    const objetivoOnline = new EventTarget()
    const objetivoVisibilidad = new EventTarget()
    const reconectar = vi.fn()
    let visible = false

    const limpiar = registrarEventosReconexion(
      reconectar,
      objetivoOnline,
      objetivoVisibilidad,
      () => visible,
    )

    objetivoOnline.dispatchEvent(new Event('online'))
    expect(reconectar).toHaveBeenCalledTimes(1)

    objetivoVisibilidad.dispatchEvent(new Event('visibilitychange'))
    expect(reconectar).toHaveBeenCalledTimes(1)

    visible = true
    objetivoVisibilidad.dispatchEvent(new Event('visibilitychange'))
    expect(reconectar).toHaveBeenCalledTimes(2)

    limpiar()
    objetivoOnline.dispatchEvent(new Event('online'))
    objetivoVisibilidad.dispatchEvent(new Event('visibilitychange'))
    expect(reconectar).toHaveBeenCalledTimes(2)
  })

  it('omite la reconexión cuando el WebSocket ya está conectado o conectando', () => {
    const objetivoOnline = new EventTarget()
    const objetivoVisibilidad = new EventTarget()
    const reconectar = vi.fn()
    const puedeReconectar = vi.fn(() => false)
    let visible = true

    const limpiar = registrarEventosReconexion(
      reconectar,
      objetivoOnline,
      objetivoVisibilidad,
      () => visible,
      puedeReconectar,
    )

    objetivoOnline.dispatchEvent(new Event('online'))
    objetivoVisibilidad.dispatchEvent(new Event('visibilitychange'))
    expect(reconectar).not.toHaveBeenCalled()

    puedeReconectar.mockReturnValue(true)
    objetivoOnline.dispatchEvent(new Event('online'))
    objetivoVisibilidad.dispatchEvent(new Event('visibilitychange'))
    expect(reconectar).toHaveBeenCalledTimes(2)

    visible = false
    objetivoVisibilidad.dispatchEvent(new Event('visibilitychange'))
    expect(reconectar).toHaveBeenCalledTimes(2)
    limpiar()
  })
})

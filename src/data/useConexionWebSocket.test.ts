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
})

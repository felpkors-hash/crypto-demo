export type ModoAcceso = 'entrar' | 'registro'

export const EVENTO_SOLICITAR_ACCESO = 'eyesfx:solicitar-acceso'

export function solicitarAcceso(modo: ModoAcceso = 'entrar'): void {
  if (typeof window === 'undefined') {
    return
  }
  window.dispatchEvent(
    new CustomEvent(EVENTO_SOLICITAR_ACCESO, { detail: { modo } }),
  )
}

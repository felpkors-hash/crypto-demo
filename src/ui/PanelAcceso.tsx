import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useCarteraApp } from '../data/contextoCartera'
import './Acceso.css'

type ModoAcceso = 'entrar' | 'registro'

export function PanelAcceso() {
  const idBase = useId()
  const { auth, limpiarSesion } = useCarteraApp()
  const [abierto, setAbierto] = useState(false)
  const [modo, setModo] = useState<ModoAcceso>('entrar')
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)

  if (!auth.configurado) {
    return null
  }

  if (auth.cargando) {
    return <span className="auth-status">Verificando…</span>
  }

  if (auth.usuario) {
    return (
      <div className="auth-user">
        <span className="auth-user__email" title={auth.usuario.email ?? ''}>
          {auth.usuario.email ?? 'Cuenta activa'}
        </span>
        <button
          type="button"
          className="auth-button auth-button--ghost"
          onClick={() => {
            limpiarSesion()
            void auth.cerrarSesion()
          }}
        >
          Cerrar sesión
        </button>
      </div>
    )
  }

  function cerrarModal(): void {
    if (enviando) {
      return
    }
    setAbierto(false)
    setError(null)
    setMensaje(null)
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault()
    setError(null)
    setMensaje(null)

    const emailLimpio = correo.trim()
    if (!emailLimpio || !contrasena) {
      setError('Introduce tu correo y tu contraseña.')
      return
    }

    if (modo === 'registro' && contrasena.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.')
      return
    }

    setEnviando(true)
    try {
      const resultado =
        modo === 'entrar'
          ? await auth.iniciarSesion(emailLimpio, contrasena)
          : await auth.registrarse(emailLimpio, contrasena)

      if (!resultado.ok) {
        setError(resultado.error)
        return
      }

      if (resultado.requiereConfirmacionCorreo) {
        setMensaje(
          'Cuenta creada. Revisa tu correo para confirmarla antes de iniciar sesión.',
        )
        setContrasena('')
        return
      }

      setCorreo('')
      setContrasena('')
      setAbierto(false)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="auth-button"
        onClick={() => {
          setError(null)
          setMensaje(null)
          setAbierto(true)
        }}
      >
        Iniciar sesión
      </button>

      {abierto && (
        <div
          className="auth-modal-backdrop"
          role="presentation"
          onClick={cerrarModal}
        >
          <div
            className="auth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${idBase}-titulo`}
            onClick={(evento) => evento.stopPropagation()}
          >
            <header className="auth-modal__header">
              <div>
                <p className="screen-kicker">Sincronización en la nube</p>
                <h2 id={`${idBase}-titulo`}>
                  {modo === 'entrar' ? 'Iniciar sesión' : 'Crear cuenta'}
                </h2>
              </div>
              <button
                type="button"
                className="auth-modal__close"
                aria-label="Cerrar ventana"
                onClick={cerrarModal}
              >
                ×
              </button>
            </header>

            <div className="auth-tabs" role="tablist" aria-label="Modo de acceso">
              <button
                type="button"
                role="tab"
                aria-selected={modo === 'entrar'}
                className={
                  modo === 'entrar' ? 'auth-tabs__item is-active' : 'auth-tabs__item'
                }
                onClick={() => {
                  setModo('entrar')
                  setError(null)
                  setMensaje(null)
                }}
              >
                Entrar
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={modo === 'registro'}
                className={
                  modo === 'registro'
                    ? 'auth-tabs__item is-active'
                    : 'auth-tabs__item'
                }
                onClick={() => {
                  setModo('registro')
                  setError(null)
                  setMensaje(null)
                }}
              >
                Registrarse
              </button>
            </div>

            <form
              className="auth-form"
              onSubmit={(evento) => void manejarEnvio(evento)}
            >
              <label htmlFor={`${idBase}-correo`}>
                Correo electrónico
                <input
                  id={`${idBase}-correo`}
                  type="email"
                  autoComplete="email"
                  required
                  value={correo}
                  onChange={(evento) => setCorreo(evento.target.value)}
                  placeholder="tu@correo.com"
                />
              </label>
              <label htmlFor={`${idBase}-contrasena`}>
                Contraseña
                <input
                  id={`${idBase}-contrasena`}
                  type="password"
                  autoComplete={
                    modo === 'entrar' ? 'current-password' : 'new-password'
                  }
                  required
                  value={contrasena}
                  onChange={(evento) => setContrasena(evento.target.value)}
                  placeholder="Mínimo 6 caracteres"
                />
              </label>

              {error !== null && (
                <p className="auth-feedback auth-feedback--error" role="alert">
                  {error}
                </p>
              )}

              {mensaje !== null && (
                <p className="auth-feedback auth-feedback--info" role="status">
                  {mensaje}
                </p>
              )}

              <button
                type="submit"
                className="boton boton--primario auth-form__submit"
                disabled={enviando}
              >
                {enviando
                  ? 'Procesando…'
                  : modo === 'entrar'
                    ? 'Entrar a mi cartera'
                    : 'Crear cuenta'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

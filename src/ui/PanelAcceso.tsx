import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useCarteraApp } from '../data/contextoCartera'
import './Acceso.css'
import { MiPerfil } from './MiPerfil'
import { validarDatosRegistro } from '../data/validacionRegistro'

type ModoAcceso = 'entrar' | 'registro'

export function PanelAcceso() {
  const idBase = useId()
  const { auth } = useCarteraApp()
  const [abierto, setAbierto] = useState(false)
  const [modo, setModo] = useState<ModoAcceso>('entrar')
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmarContrasena, setConfirmarContrasena] = useState('')
  const [nombre, setNombre] = useState('')
  const [apellido, setApellido] = useState('')
  const [contacto, setContacto] = useState('')
  const [fechaNacimiento, setFechaNacimiento] = useState('')
  const [aceptaAviso, setAceptaAviso] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [errorCerrarSesion, setErrorCerrarSesion] = useState<string | null>(
    null,
  )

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
        <MiPerfil usuario={auth.usuario} />
        {errorCerrarSesion !== null && (
          <span className="auth-feedback auth-feedback--error" role="alert">
            {errorCerrarSesion}
          </span>
        )}
        <button
          type="button"
          className="auth-button auth-button--ghost"
          disabled={auth.cerrandoSesion}
          onClick={() => {
            setErrorCerrarSesion(null)
            void auth.cerrarSesion().then((resultado) => {
              if (resultado !== null && !resultado.ok) {
                setErrorCerrarSesion(resultado.error)
              }
            })
          }}
        >
          {auth.cerrandoSesion ? 'Cerrando sesión…' : 'Cerrar sesión'}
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

    if (modo === 'registro') {
      const errorRegistro = validarDatosRegistro(
        contrasena,
        confirmarContrasena,
        fechaNacimiento,
      )
      if (errorRegistro !== null) {
        setError(errorRegistro)
        return
      }
    }

    if (
      modo === 'registro' &&
      (!nombre.trim() || !apellido.trim() || !contacto.trim())
    ) {
      setError('Completa nombre, apellido y contacto.')
      return
    }

    if (modo === 'registro' && !aceptaAviso) {
      setError('Acepta el aviso de privacidad y simulación para continuar.')
      return
    }

    setEnviando(true)
    try {
      const resultado =
        modo === 'entrar'
          ? await auth.iniciarSesion(emailLimpio, contrasena)
          : await auth.registrarse(emailLimpio, contrasena, {
              nombre,
              apellido,
              contacto,
              fecha_nacimiento: fechaNacimiento,
            })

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
      setConfirmarContrasena('')
      setAbierto(false)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <>
      {errorCerrarSesion !== null && (
        <p className="auth-feedback auth-feedback--error" role="alert">
          {errorCerrarSesion}
        </p>
      )}
      <button
        type="button"
        className="auth-button"
        onClick={() => {
          setErrorCerrarSesion(null)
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
              {modo === 'registro' && (
                <>
                  <label htmlFor={`${idBase}-nombre`}>
                    Nombre
                    <input
                      id={`${idBase}-nombre`}
                      autoComplete="given-name"
                      required
                      value={nombre}
                      onChange={(evento) => setNombre(evento.target.value)}
                    />
                  </label>
                  <label htmlFor={`${idBase}-apellido`}>
                    Apellido
                    <input
                      id={`${idBase}-apellido`}
                      autoComplete="family-name"
                      required
                      value={apellido}
                      onChange={(evento) => setApellido(evento.target.value)}
                    />
                  </label>
                  <label htmlFor={`${idBase}-contacto`}>
                    Contacto (teléfono o WhatsApp)
                    <input
                      id={`${idBase}-contacto`}
                      type="tel"
                      autoComplete="tel"
                      required
                      value={contacto}
                      onChange={(evento) => setContacto(evento.target.value)}
                    />
                  </label>
                  <label htmlFor={`${idBase}-fecha-nacimiento`}>
                    Fecha de nacimiento
                    <input
                      id={`${idBase}-fecha-nacimiento`}
                      type="date"
                      autoComplete="bday"
                      required
                      value={fechaNacimiento}
                      onChange={(evento) =>
                        setFechaNacimiento(evento.target.value)
                      }
                    />
                  </label>
                </>
              )}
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
                  placeholder={
                    modo === 'registro'
                      ? 'Mínimo 8 caracteres'
                      : undefined
                  }
                  minLength={modo === 'registro' ? 8 : undefined}
                />
              </label>
              {modo === 'registro' && (
                <label htmlFor={`${idBase}-confirmar-contrasena`}>
                  Confirmar contraseña
                  <input
                    id={`${idBase}-confirmar-contrasena`}
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={confirmarContrasena}
                    onChange={(evento) =>
                      setConfirmarContrasena(evento.target.value)
                    }
                    placeholder="Repite tu contraseña"
                  />
                </label>
              )}
              {modo === 'registro' && (
                <label className="auth-consent">
                  <input
                    type="checkbox"
                    required
                    checked={aceptaAviso}
                    onChange={(evento) => setAceptaAviso(evento.target.checked)}
                  />
                  <span>
                    Acepto que se guarden mi nombre, apellido, correo y contacto. La
                    app es una simulación: no maneja dinero ni órdenes reales.
                  </span>
                </label>
              )}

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

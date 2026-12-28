import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { useAuthApp } from '../data/contextoAuth'
import './Acceso.css'
import { Enlace } from './navegacion'
import { MiPerfil } from './MiPerfil'
import { validarDatosRegistro } from '../data/validacionRegistro'
import { traducirMensaje } from '../i18n'
import { useIdioma } from './contextoIdioma'
import { EVENTO_SOLICITAR_ACCESO } from './solicitarAcceso'
import type { ModoAcceso } from './solicitarAcceso'

export function PanelAcceso() {
  const idBase = useId()
  const auth = useAuthApp()
  const { idioma, t } = useIdioma()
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

  useEffect(() => {
    if (!abierto) {
      return
    }

    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = overflowAnterior
    }
  }, [abierto])

  useEffect(() => {
    function alSolicitarAcceso(evento: Event): void {
      const detalle = (evento as CustomEvent<{ modo?: ModoAcceso }>).detail
      setModo(detalle?.modo === 'registro' ? 'registro' : 'entrar')
      setError(null)
      setMensaje(null)
      setErrorCerrarSesion(null)
      setAbierto(true)
    }

    window.addEventListener(EVENTO_SOLICITAR_ACCESO, alSolicitarAcceso)
    return () => {
      window.removeEventListener(EVENTO_SOLICITAR_ACCESO, alSolicitarAcceso)
    }
  }, [])

  if (!auth.configurado) {
    return null
  }

  if (auth.cargando) {
    return <span className="auth-status">{t('Verificando…')}</span>
  }

  if (auth.usuario) {
    return (
      <div className="auth-user">
        <span className="auth-user__email" title={auth.usuario.email ?? ''}>
          {auth.usuario.email ?? t('Cuenta activa')}
        </span>
        <MiPerfil usuario={auth.usuario} />
        {errorCerrarSesion !== null && (
          <span className="auth-feedback auth-feedback--error" role="alert">
            {traducirMensaje(errorCerrarSesion, idioma)}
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
          {auth.cerrandoSesion
            ? t('Cerrando sesión…')
            : t('Cerrar sesión')}
        </button>
      </div>
    )
  }

  function cerrarModal(): void {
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
        {t('Iniciar sesión')}
      </button>

      {abierto &&
        createPortal(
          <div
            className="auth-modal-backdrop auth-modal-backdrop--registration"
            role="presentation"
            onClick={cerrarModal}
          >
            <div
              className="auth-modal auth-modal--registration"
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${idBase}-titulo`}
              onClick={(evento) => evento.stopPropagation()}
            >
              <header className="auth-modal__header">
                <div>
                  <p className="screen-kicker">
                    {t('Sincronización en la nube')}
                  </p>
                  <h2 id={`${idBase}-titulo`}>
                    {modo === 'entrar'
                      ? t('Iniciar sesión')
                      : t('Crear cuenta')}
                  </h2>
                </div>
                <button
                  type="button"
                  className="auth-modal__close"
                  aria-label={t('Cerrar ventana')}
                  onClick={cerrarModal}
                >
                  ×
                </button>
              </header>

              <div className="auth-modal__scroll">
                <div
                  className="auth-tabs"
                  role="tablist"
                  aria-label={t('Modo de acceso')}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modo === 'entrar'}
                    className={
                      modo === 'entrar'
                        ? 'auth-tabs__item is-active'
                        : 'auth-tabs__item'
                    }
                    onClick={() => {
                      setModo('entrar')
                      setError(null)
                      setMensaje(null)
                    }}
                  >
                    {t('Entrar')}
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
                    {t('Registrarse')}
                  </button>
                </div>

                <form
                  className="auth-form"
                  onSubmit={(evento) => void manejarEnvio(evento)}
                >
                  <label htmlFor={`${idBase}-correo`}>
                    {t('Correo electrónico')}
                    <input
                      id={`${idBase}-correo`}
                      type="email"
                      autoComplete="email"
                      required
                      value={correo}
                      onChange={(evento) => setCorreo(evento.target.value)}
                      placeholder={t('tu@correo.com')}
                    />
                  </label>
                  {modo === 'registro' && (
                    <>
                      <label htmlFor={`${idBase}-nombre`}>
                        {t('Nombre')}
                        <input
                          id={`${idBase}-nombre`}
                          autoComplete="given-name"
                          required
                          value={nombre}
                          onChange={(evento) => setNombre(evento.target.value)}
                        />
                      </label>
                      <label htmlFor={`${idBase}-apellido`}>
                        {t('Apellido')}
                        <input
                          id={`${idBase}-apellido`}
                          autoComplete="family-name"
                          required
                          value={apellido}
                          onChange={(evento) => setApellido(evento.target.value)}
                        />
                      </label>
                      <label htmlFor={`${idBase}-contacto`}>
                        {t('Contacto (teléfono o WhatsApp)')}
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
                        {t('Fecha de nacimiento')}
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
                    {t('Contraseña')}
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
                          ? t('Mínimo 8 caracteres')
                          : undefined
                      }
                      minLength={modo === 'registro' ? 8 : undefined}
                    />
                  </label>
                  {modo === 'registro' && (
                    <label htmlFor={`${idBase}-confirmar-contrasena`}>
                      {t('Confirmar contraseña')}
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
                        placeholder={t('Repite tu contraseña')}
                      />
                    </label>
                  )}
                  {modo === 'registro' && (
                    <label className="auth-consent">
                      <input
                        type="checkbox"
                        required
                        checked={aceptaAviso}
                        onChange={(evento) =>
                          setAceptaAviso(evento.target.checked)
                        }
                      />
                      <span>
                        {t(
                          'Acepto que se guarden mi nombre, apellido, correo y contacto. La app es una simulación: no maneja dinero ni órdenes reales.',
                        )}
                      </span>
                    </label>
                  )}

                  {error !== null && (
                    <p
                      className="auth-feedback auth-feedback--error"
                      role="alert"
                    >
                      {traducirMensaje(error, idioma)}
                    </p>
                  )}

                  {mensaje !== null && (
                    <p
                      className="auth-feedback auth-feedback--info"
                      role="status"
                    >
                      {traducirMensaje(mensaje, idioma)}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="boton boton--primario auth-form__submit"
                    disabled={enviando}
                  >
                    {enviando
                      ? t('Procesando…')
                      : modo === 'entrar'
                        ? t('Entrar a mi cartera')
                        : t('Crear cuenta')}
                  </button>
                  <p className="auth-legal">
                    {t('Al usar tu cuenta aceptas las condiciones de uso.')}{' '}
                    <Enlace
                      ruta={{ nombre: 'privacidad' }}
                      onClick={cerrarModal}
                    >
                      {t('Política de privacidad')}
                    </Enlace>{' '}
                    ·{' '}
                    <Enlace
                      ruta={{ nombre: 'terminos' }}
                      onClick={cerrarModal}
                    >
                      {t('Términos de uso')}
                    </Enlace>
                  </p>
                </form>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { useAuthApp } from '../data/contextoAuth'
import {
  crearNumeroCuenta,
  type PerfilInversor,
} from '../data/perfilInversor'
import './Acceso.css'
import { Enlace } from './navegacion'
import {
  evaluarRequisitosContrasena,
  validarContrasenaRegistro,
  validarConfirmacionContrasena,
  validarEdadRegistro,
} from '../data/validacionRegistro'
import { traducirMensaje } from '../i18n'
import { useIdioma } from './contextoIdioma'
import { EVENTO_SOLICITAR_ACCESO } from './solicitarAcceso'
import type { ModoAcceso } from './solicitarAcceso'
import { ErrorCampo } from './ErrorFormulario'

const PREGUNTAS_PERFIL = [
  {
    clave: 'experiencia',
    pregunta: '¿Cuánto tiempo llevas aprendiendo sobre inversiones?',
    opciones: [
      ['ninguna', 'Aún no tengo experiencia'],
      ['menos-un-ano', 'Menos de 1 año'],
      ['uno-a-tres', 'De 1 a 3 años'],
      ['mas-de-tres', 'Más de 3 años'],
    ],
  },
  {
    clave: 'horizonte',
    pregunta: '¿Cuál es tu horizonte de inversión?',
    opciones: [
      ['menos-de-un-ano', 'Menos de 1 año'],
      ['uno-a-tres', 'De 1 a 3 años'],
      ['tres-a-cinco', 'De 3 a 5 años'],
      ['mas-de-cinco', 'Más de 5 años'],
    ],
  },
  {
    clave: 'objetivo',
    pregunta: '¿Cuál es tu objetivo principal al aprender?',
    opciones: [
      ['aprender', 'Aprender y explorar'],
      ['preservar', 'Preservar capital'],
      ['crecimiento', 'Buscar crecimiento'],
      ['ingresos', 'Generar ingresos'],
    ],
  },
  {
    clave: 'tolerancia',
    pregunta: '¿Cómo describirías tu tolerancia al riesgo?',
    opciones: [
      ['baja', 'Prefiero poca variación'],
      ['media', 'Acepto variación moderada'],
      ['alta', 'Acepto variación alta'],
    ],
  },
  {
    clave: 'conocimiento',
    pregunta: '¿Cómo describirías tu conocimiento de productos financieros?',
    opciones: [
      ['ninguno', 'Ninguno'],
      ['basico', 'Básico'],
      ['intermedio', 'Intermedio'],
      ['avanzado', 'Avanzado'],
    ],
  },
  {
    clave: 'resultadoEsperado',
    pregunta: 'En el plazo estimado, ¿cuál es el resultado esperado?',
    opciones: [
      ['8', '8%'],
      ['8-a-15', '8% a 15%'],
      ['15-a-30', '15% a 30%'],
      ['mas-de-30', 'Más de 30%'],
    ],
  },
] as const

export function PanelAcceso() {
  const idBase = useId()
  const auth = useAuthApp()
  const { idioma, t } = useIdioma()
  const [abierto, setAbierto] = useState(false)
  const [modo, setModo] = useState<ModoAcceso>('entrar')
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [confirmarContrasena, setConfirmarContrasena] = useState('')
  const [mostrarContrasena, setMostrarContrasena] = useState(false)
  const [mostrarConfirmarContrasena, setMostrarConfirmarContrasena] =
    useState(false)
  const [nombre, setNombre] = useState('')
  const [apellido, setApellido] = useState('')
  const [contacto, setContacto] = useState('')
  const [fechaNacimiento, setFechaNacimiento] = useState('')
  const [aceptaAviso, setAceptaAviso] = useState(false)
  const [pasoRegistro, setPasoRegistro] = useState<1 | 2>(1)
  const [respuestasPerfil, setRespuestasPerfil] =
    useState<Partial<PerfilInversor>>({})
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [erroresCampos, setErroresCampos] = useState<Record<string, string>>({})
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
      setPasoRegistro(1)
      setError(null)
      setErroresCampos({})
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
    setErroresCampos({})
    setMensaje(null)
    setPasoRegistro(1)
  }

  async function manejarEnvio(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault()
    setError(null)
    setErroresCampos({})
    setMensaje(null)

    const emailLimpio = correo.trim()
    const errores: Record<string, string> = {}

    if (modo === 'registro' && pasoRegistro === 2) {
      for (const pregunta of PREGUNTAS_PERFIL) {
        if (!respuestasPerfil[pregunta.clave]) {
          errores[pregunta.clave] = t('Selecciona una opción.')
        }
      }

      if (Object.keys(errores).length > 0) {
        setErroresCampos(errores)
        setError(t('Responde todas las preguntas para continuar.'))
        return
      }
    } else {
      if (!emailLimpio) {
        errores.correo =
          modo === 'registro'
            ? t('Escribe tu correo electrónico.')
            : t('Este campo es obligatorio.')
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpio)) {
        errores.correo = t('Introduce un correo electrónico válido.')
      }
      if (!contrasena && modo === 'entrar') {
        errores.contrasena = t('Este campo es obligatorio.')
      }

      if (modo === 'registro') {
        if (!nombre.trim()) errores.nombre = t('Escribe tu nombre.')
        if (!apellido.trim()) errores.apellido = t('Escribe tu apellido.')
        if (!contacto.trim()) errores.contacto = t('Escribe tu contacto.')
        if (!fechaNacimiento) {
          errores.fechaNacimiento = t('Elige tu fecha de nacimiento.')
        }
        if (!confirmarContrasena) {
          errores.confirmarContrasena = t('Confirma tu contraseña.')
        }
        if (!aceptaAviso) errores.aceptaAviso = t('Este campo es obligatorio.')

        if (contrasena) {
          const errorContrasena = validarContrasenaRegistro(contrasena)
          if (errorContrasena) {
            errores.contrasena = traducirMensaje(errorContrasena, idioma)
          }
        } else {
          errores.contrasena = t('Escribe tu contraseña.')
        }
        if (confirmarContrasena) {
          const errorConfirmacion = validarConfirmacionContrasena(
            confirmarContrasena,
            contrasena,
          )
          if (errorConfirmacion) {
            errores.confirmarContrasena = traducirMensaje(
              errorConfirmacion,
              idioma,
            )
          }
        }
        if (fechaNacimiento) {
          const errorEdad = validarEdadRegistro(fechaNacimiento)
          if (errorEdad) {
            errores.fechaNacimiento = traducirMensaje(errorEdad, idioma)
          }
        }
      }
    }

    if (Object.keys(errores).length > 0) {
      setErroresCampos(errores)
      setError(t('Revisa los campos marcados e inténtalo de nuevo.'))
      return
    }

    if (modo === 'registro' && pasoRegistro === 1) {
      setPasoRegistro(2)
      setError(null)
      return
    }

    setEnviando(true)
    try {
      const resultado =
        modo === 'entrar'
          ? await auth.iniciarSesion(emailLimpio, contrasena)
          : await auth.registrarse(emailLimpio, contrasena, {
              nombre: nombre.trim(),
              apellido: apellido.trim(),
              contacto: contacto.trim(),
              fecha_nacimiento: fechaNacimiento,
              numero_cuenta: crearNumeroCuenta(),
              perfil_inversor: respuestasPerfil as PerfilInversor,
            })

      if (!resultado.ok) {
        const mensajeError = traducirMensaje(resultado.error, idioma)
        setError(mensajeError)
        if (modo === 'registro' && resultado.error === 'Ese correo ya está registrado.') {
          setErroresCampos({ correo: mensajeError })
        }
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
      setPasoRegistro(1)
      setRespuestasPerfil({})
      setAbierto(false)
    } catch {
      setError(t('No se pudo completar la operación de sesión.'))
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
          setErroresCampos({})
          setMensaje(null)
          setPasoRegistro(1)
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
                      setPasoRegistro(1)
                      setError(null)
                      setErroresCampos({})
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
                      setPasoRegistro(1)
                      setError(null)
                      setErroresCampos({})
                      setMensaje(null)
                    }}
                  >
                    {t('Registrarse')}
                  </button>
                </div>

                {modo === 'registro' && (
                  <p className="auth-step-indicator" aria-live="polite">
                    {t('Paso {actual} de {total}', {
                      actual: pasoRegistro,
                      total: 2,
                    })}
                    <span>
                      {pasoRegistro === 1
                        ? t('Datos de cuenta')
                        : t('Perfil educativo')}
                    </span>
                  </p>
                )}

                <form
                  className={`auth-form${modo === 'registro' && pasoRegistro === 1 ? ' auth-form--registration' : ''}`}
                  noValidate
                  onSubmit={(evento) => void manejarEnvio(evento)}
                >
                  {(modo === 'entrar' || pasoRegistro === 1) && (
                    <>
                      <label htmlFor={`${idBase}-correo`}>
                        {t('Correo electrónico')}
                        <input
                          id={`${idBase}-correo`}
                          type="email"
                          autoComplete="email"
                          required
                          aria-required="true"
                          aria-invalid={Boolean(erroresCampos.correo)}
                          aria-describedby={`${idBase}-correo-error`}
                          value={correo}
                          onChange={(evento) => {
                            setCorreo(evento.target.value)
                            setErroresCampos((actuales) => ({
                              ...actuales,
                              correo: '',
                            }))
                          }}
                          placeholder={t('tu@correo.com')}
                        />
                      </label>
                      <ErrorCampo
                        id={`${idBase}-correo-error`}
                        mensaje={erroresCampos.correo || null}
                      />
                    </>
                  )}
                  {modo === 'registro' && pasoRegistro === 1 && (
                    <>
                      <div className="auth-name-fields">
                        <div>
                          <label htmlFor={`${idBase}-nombre`}>
                            {t('Nombre')}
                            <input
                              id={`${idBase}-nombre`}
                              autoComplete="given-name"
                              required
                              aria-required="true"
                              aria-invalid={Boolean(erroresCampos.nombre)}
                              aria-describedby={`${idBase}-nombre-error`}
                              value={nombre}
                              onChange={(evento) => {
                                setNombre(evento.target.value)
                                setErroresCampos((actuales) => ({ ...actuales, nombre: '' }))
                              }}
                            />
                          </label>
                          <ErrorCampo id={`${idBase}-nombre-error`} mensaje={erroresCampos.nombre || null} />
                        </div>
                        <div>
                          <label htmlFor={`${idBase}-apellido`}>
                            {t('Apellido')}
                            <input
                              id={`${idBase}-apellido`}
                              autoComplete="family-name"
                              required
                              aria-required="true"
                              aria-invalid={Boolean(erroresCampos.apellido)}
                              aria-describedby={`${idBase}-apellido-error`}
                              value={apellido}
                              onChange={(evento) => {
                                setApellido(evento.target.value)
                                setErroresCampos((actuales) => ({ ...actuales, apellido: '' }))
                              }}
                            />
                          </label>
                          <ErrorCampo id={`${idBase}-apellido-error`} mensaje={erroresCampos.apellido || null} />
                        </div>
                      </div>
                      <label htmlFor={`${idBase}-contacto`}>
                        {t('Contacto (teléfono o WhatsApp)')}
                        <input
                          id={`${idBase}-contacto`}
                          type="tel"
                          autoComplete="tel"
                          required
                          aria-required="true"
                          aria-invalid={Boolean(erroresCampos.contacto)}
                          aria-describedby={`${idBase}-contacto-error`}
                          value={contacto}
                          onChange={(evento) => {
                            setContacto(evento.target.value)
                            setErroresCampos((actuales) => ({ ...actuales, contacto: '' }))
                          }}
                        />
                      </label>
                      <ErrorCampo id={`${idBase}-contacto-error`} mensaje={erroresCampos.contacto || null} />
                      <label htmlFor={`${idBase}-fecha-nacimiento`}>
                        {t('Fecha de nacimiento')}
                        <input
                          id={`${idBase}-fecha-nacimiento`}
                          type="date"
                          autoComplete="bday"
                          required
                          aria-required="true"
                          aria-invalid={Boolean(erroresCampos.fechaNacimiento)}
                          aria-describedby={`${idBase}-fecha-error`}
                          value={fechaNacimiento}
                          onChange={(evento) => {
                            setFechaNacimiento(evento.target.value)
                            setErroresCampos((actuales) => ({ ...actuales, fechaNacimiento: '' }))
                          }}
                        />
                      </label>
                      <ErrorCampo id={`${idBase}-fecha-error`} mensaje={erroresCampos.fechaNacimiento || null} />
                    </>
                  )}
                  {(modo === 'entrar' || pasoRegistro === 1) &&                   <label htmlFor={`${idBase}-contrasena`}>
                    {t('Contraseña')}
                    <div className="auth-password-field">
                    <input
                      id={`${idBase}-contrasena`}
                      type={mostrarContrasena ? 'text' : 'password'}
                      autoComplete={
                        modo === 'entrar' ? 'current-password' : 'new-password'
                      }
                      required
                      aria-required="true"
                      aria-invalid={Boolean(erroresCampos.contrasena)}
                      aria-describedby={`${idBase}-contrasena-error`}
                      value={contrasena}
                      onChange={(evento) => {
                        setContrasena(evento.target.value)
                        setErroresCampos((actuales) => ({ ...actuales, contrasena: '' }))
                      }}
                      placeholder={
                        modo === 'registro'
                          ? t('Mínimo 8 caracteres')
                          : undefined
                      }
                      minLength={modo === 'registro' ? 8 : undefined}
                    />
                    <button
                      type="button"
                      className="auth-password-field__toggle"
                      aria-label={mostrarContrasena ? t('Ocultar contraseña') : t('Mostrar contraseña')}
                      aria-pressed={mostrarContrasena}
                      onClick={() => setMostrarContrasena((actual) => !actual)}
                    >
                      {mostrarContrasena ? (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M2.7 12s3.3-5 9.3-5 9.3 5 9.3 5-3.3 5-9.3 5-9.3-5-9.3-5Z" />
                          <circle cx="12" cy="12" r="2.5" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d="M2.7 12s3.3-5 9.3-5 9.3 5 9.3 5-3.3 5-9.3 5-9.3-5-9.3-5Z" />
                          <circle cx="12" cy="12" r="2.5" />
                          <path d="M4 20 20 4" />
                        </svg>
                      )}
                    </button>
                    </div>
                  </label>}
                  {(modo === 'entrar' || pasoRegistro === 1) && <ErrorCampo id={`${idBase}-contrasena-error`} mensaje={erroresCampos.contrasena || null} />}
                  {modo === 'registro' && pasoRegistro === 1 && (
                    (() => {
                      const requisitos = evaluarRequisitosContrasena(contrasena)
                      const todosCumplidos = Object.values(requisitos).every(
                        Boolean,
                      )
                      const cantidadCumplida = Object.values(requisitos).filter(
                        Boolean,
                      ).length
                      return (
                        <>
                          <div className="auth-password-guidance">
                            <div className="auth-password-meter" aria-hidden="true">
                              {Object.values(requisitos).map((cumplido, indice) => (
                                <span
                                  key={indice}
                                  className={cumplido ? 'is-valid' : ''}
                                />
                              ))}
                              <span className="auth-password-meter__count">
                                {cantidadCumplida}/5
                              </span>
                            </div>
                            <ul
                              className={`auth-password-requirements ${
                                todosCumplidos ? 'is-complete' : ''
                              }`}
                              aria-label={t('Requisitos de contraseña')}
                              aria-live="polite"
                            >
                            {(
                              [
                                ['longitud', '8 caracteres'],
                                ['mayuscula', 'Mayúscula'],
                                ['minuscula', 'Minúscula'],
                                ['numero', 'Número'],
                                ['caracterEspecial', 'Carácter especial'],
                              ] as const
                            ).map(([clave, etiqueta]) => {
                              const valido = requisitos[clave]
                              return (
                                <li
                                  key={clave}
                                  className={valido ? 'is-valid' : 'is-invalid'}
                                  aria-label={`${t(etiqueta)}: ${t(valido ? 'Cumplido' : 'Pendiente')}`}
                                >
                                  <span aria-hidden="true">
                                    {valido ? '✓' : '×'}
                                  </span>
                                  {t(etiqueta)}
                                </li>
                              )
                            })}
                            </ul>
                          </div>
                        </>
                      )
                    })()
                  )}
                  {modo === 'registro' && pasoRegistro === 1 && (
                    <label htmlFor={`${idBase}-confirmar-contrasena`}>
                      {t('Confirmar contraseña')}
                      <div className="auth-password-field">
                      <input
                        id={`${idBase}-confirmar-contrasena`}
                        type={mostrarConfirmarContrasena ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        aria-required="true"
                        minLength={8}
                        value={confirmarContrasena}
                        aria-invalid={Boolean(
                          erroresCampos.confirmarContrasena ||
                            (confirmarContrasena.length > 0 &&
                              confirmarContrasena !== contrasena),
                        )}
                        aria-describedby={`${idBase}-confirmar-error ${idBase}-confirmar-status`}
                        onChange={(evento) => {
                          setConfirmarContrasena(evento.target.value)
                          setErroresCampos((actuales) => ({ ...actuales, confirmarContrasena: '' }))
                        }}
                        placeholder={t('Repite tu contraseña')}
                      />
                      <button
                        type="button"
                        className="auth-password-field__toggle"
                        aria-label={mostrarConfirmarContrasena ? t('Ocultar contraseña') : t('Mostrar contraseña')}
                        aria-pressed={mostrarConfirmarContrasena}
                        onClick={() => setMostrarConfirmarContrasena((actual) => !actual)}
                      >
                        {mostrarConfirmarContrasena ? (
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M2.7 12s3.3-5 9.3-5 9.3 5 9.3 5-3.3 5-9.3 5-9.3-5-9.3-5Z" />
                            <circle cx="12" cy="12" r="2.5" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M2.7 12s3.3-5 9.3-5 9.3 5 9.3 5-3.3 5-9.3 5-9.3-5-9.3-5Z" />
                            <circle cx="12" cy="12" r="2.5" />
                            <path d="M4 20 20 4" />
                          </svg>
                        )}
                      </button>
                      </div>
                    </label>
                  )}
                  {modo === 'registro' && pasoRegistro === 1 && confirmarContrasena.length > 0 && (
                    <p
                      id={`${idBase}-confirmar-status`}
                      className={`auth-password-match ${
                        confirmarContrasena === contrasena
                          ? 'is-valid'
                          : 'is-invalid'
                      }`}
                      aria-live="polite"
                    >
                      {confirmarContrasena === contrasena
                        ? t('Las contraseñas coinciden.')
                        : t('Las contraseñas no coinciden.')}
                    </p>
                  )}
                  {modo === 'registro' && pasoRegistro === 1 && (
                    <ErrorCampo
                      id={`${idBase}-confirmar-error`}
                      mensaje={
                        confirmarContrasena.length === 0
                          ? erroresCampos.confirmarContrasena || null
                          : null
                      }
                    />
                  )}
                  {modo === 'registro' && pasoRegistro === 1 && (
                    <>
                      <label className="auth-consent">
                        <input
                          type="checkbox"
                          required
                          aria-required="true"
                          aria-invalid={Boolean(erroresCampos.aceptaAviso)}
                          aria-describedby={`${idBase}-aviso-error`}
                          checked={aceptaAviso}
                          onChange={(evento) => {
                          setAceptaAviso(evento.target.checked)
                          setErroresCampos((actuales) => ({ ...actuales, aceptaAviso: '' }))
                          }}
                        />
                        <span>
                          {t('Acepto que se guarden mis datos.')}
                        </span>
                      </label>
                      <ErrorCampo id={`${idBase}-aviso-error`} mensaje={erroresCampos.aceptaAviso || null} />
                    </>
                  )}
                  {modo === 'registro' && pasoRegistro === 2 && (
                    <div className="auth-questionnaire">
                      <h3 className="auth-questionnaire__title">
                        {t('Formulario')}
                      </h3>
                      {PREGUNTAS_PERFIL.map((pregunta) => (
                        <fieldset
                          className="auth-question"
                          key={pregunta.clave}
                          aria-describedby={`${idBase}-${pregunta.clave}-error`}
                          aria-invalid={Boolean(erroresCampos[pregunta.clave])}
                        >
                          <legend>
                            {t(pregunta.pregunta)}
                          </legend>
                          <div className="auth-question__options">
                            {pregunta.opciones.map(([valor, etiqueta]) => (
                              <label
                                className="auth-question__option"
                                key={valor}
                              >
                                <input
                                  type="radio"
                                  name={`${idBase}-${pregunta.clave}`}
                                  value={valor}
                                  required
                                  aria-required="true"
                                  checked={
                                    respuestasPerfil[pregunta.clave] === valor
                                  }
                                  onChange={() => {
                                    setRespuestasPerfil((actual) => ({
                                      ...actual,
                                      [pregunta.clave]: valor,
                                    }) as Partial<PerfilInversor>)
                                    setErroresCampos((actuales) => ({
                                      ...actuales,
                                      [pregunta.clave]: '',
                                    }))
                                  }}
                                />
                                <span>{t(etiqueta)}</span>
                              </label>
                            ))}
                          </div>
                          <ErrorCampo
                            id={`${idBase}-${pregunta.clave}-error`}
                            mensaje={erroresCampos[pregunta.clave] || null}
                          />
                        </fieldset>
                      ))}
                    </div>
                  )}

                  {mensaje !== null && (
                    <p
                      className="auth-feedback auth-feedback--info"
                      role="status"
                    >
                      {traducirMensaje(mensaje, idioma)}
                    </p>
                  )}

                  {error !== null && (
                    <p className="formulario-error-general" role="alert" aria-live="assertive">
                      {error}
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
                        : pasoRegistro === 1
                          ? t('Continuar')
                          : t('Crear cuenta')}
                  </button>
                  {modo === 'registro' && pasoRegistro === 2 && (
                    <button
                      type="button"
                      className="auth-button auth-button--ghost auth-form__back"
                      onClick={() => {
                        setPasoRegistro(1)
                        setError(null)
                        setErroresCampos({})
                      }}
                    >
                      {t('Volver a datos de cuenta')}
                    </button>
                  )}
                  <p className="auth-legal">
                    {t(
                      modo === 'registro'
                        ? 'Al crear tu cuenta aceptas las condiciones de uso.'
                        : 'Al iniciar sesión aceptas las condiciones de uso.',
                    )}{' '}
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

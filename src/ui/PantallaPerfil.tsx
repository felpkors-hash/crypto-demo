import { useEffect, useId, useState } from 'react'
import type { FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  asegurarNumeroCuenta,
  guardarPerfilInversor,
  leerDatosPerfilInversor,
} from '../data/perfilInversor'
import type { PerfilInversor } from '../data/perfilInversor'
import { cargarPerfil } from '../data/perfil'
import { traducirMensaje } from '../i18n'
import { useAuthApp } from '../data/contextoAuth'
import { useIdioma } from './contextoIdioma'
import { formatearFecha } from './formato'
import { ErrorCampo } from './ErrorFormulario'
import './PantallaPerfil.css'

const PREGUNTAS = [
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
] as const

type DatosBasicos = {
  nombre: string
  apellido: string
  contacto: string
  fechaNacimiento: string
}

function textoMetadata(usuario: User, clave: string): string {
  const valor: unknown = usuario.user_metadata[clave]
  return typeof valor === 'string' ? valor : ''
}

export function PantallaPerfil() {
  const idBase = useId()
  const auth = useAuthApp()
  const { idioma, t } = useIdioma()
  const usuario = auth.usuario
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [datos, setDatos] = useState<DatosBasicos>({
    nombre: '',
    apellido: '',
    contacto: '',
    fechaNacimiento: '',
  })
  const [numeroCuenta, setNumeroCuenta] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<PerfilInversor | null>(null)
  const [respuestas, setRespuestas] = useState<Partial<PerfilInversor>>({})
  const [editando, setEditando] = useState(false)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [errorCuenta, setErrorCuenta] = useState<string | null>(null)
  const [errorGuardado, setErrorGuardado] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)
  const [erroresCampos, setErroresCampos] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!usuario) {
      return
    }

    let activo = true

    const cargar = async () => {
      const metadata = leerDatosPerfilInversor(usuario)
      const datosMetadata: DatosBasicos = {
        nombre: textoMetadata(usuario, 'nombre'),
        apellido: textoMetadata(usuario, 'apellido'),
        contacto: textoMetadata(usuario, 'contacto'),
        fechaNacimiento: textoMetadata(usuario, 'fecha_nacimiento'),
      }

      setErrorCarga(null)
      setErrorCuenta(null)
      setErrorGuardado(null)
      setDatos(datosMetadata)
      setNumeroCuenta(metadata.numero_cuenta)
      setPerfil(metadata.perfil_inversor)
      setRespuestas(metadata.perfil_inversor ?? {})
      setEditando(metadata.perfil_inversor === null)

      const [perfilCuenta, resultadoNumero] = await Promise.allSettled([
        cargarPerfil(usuario.id),
        asegurarNumeroCuenta(usuario),
      ])
      if (!activo) return

      if (perfilCuenta.status === 'rejected') {
        setErrorCarga(t('No se pudo cargar el perfil.'))
      } else if (perfilCuenta.value.ok) {
        if (perfilCuenta.value.valor) {
          setDatos({
            nombre: perfilCuenta.value.valor.nombre || datosMetadata.nombre,
            apellido: perfilCuenta.value.valor.apellido || datosMetadata.apellido,
            contacto: perfilCuenta.value.valor.contacto || datosMetadata.contacto,
            fechaNacimiento:
              perfilCuenta.value.valor.fecha_nacimiento ??
              datosMetadata.fechaNacimiento,
          })
        }
      } else {
        setErrorCarga(traducirMensaje(perfilCuenta.value.error, idioma))
      }

      if (resultadoNumero.status === 'rejected') {
        setErrorCuenta(t('No se pudo guardar el número de cuenta.'))
      } else if (resultadoNumero.value.ok) {
        setNumeroCuenta(resultadoNumero.value.numeroCuenta)
      } else {
        setErrorCuenta(traducirMensaje(resultadoNumero.value.error, idioma))
      }

      setCargando(false)
    }

    void cargar()
    return () => {
      activo = false
    }
  }, [idioma, t, usuario])

  async function guardar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault()
    setErrorGuardado(null)
    setGuardado(false)
    setErroresCampos({})

    const errores: Record<string, string> = {}
    for (const pregunta of PREGUNTAS) {
      if (!respuestas[pregunta.clave]) {
        errores[pregunta.clave] = t('Selecciona una opción.')
      }
    }
    if (Object.keys(errores).length > 0) {
      setErroresCampos(errores)
      setErrorGuardado(t('Responde todas las preguntas para continuar.'))
      return
    }
    if (!usuario) return

    setGuardando(true)
    try {
      const cuenta =
        numeroCuenta === null
          ? await asegurarNumeroCuenta(usuario)
          : { ok: true as const, numeroCuenta }
      if (!cuenta.ok) {
        setErrorCuenta(traducirMensaje(cuenta.error, idioma))
        setErrorGuardado(traducirMensaje(cuenta.error, idioma))
        return
      }

      setErrorCuenta(null)
      setNumeroCuenta(cuenta.numeroCuenta)
      const resultado = await guardarPerfilInversor(
        cuenta.numeroCuenta,
        respuestas as PerfilInversor,
      )
      if (!resultado.ok) {
        setErrorGuardado(traducirMensaje(resultado.error, idioma))
        return
      }

      setPerfil(respuestas as PerfilInversor)
      setEditando(false)
      setGuardado(true)
    } catch {
      setErrorGuardado(t('No se pudo guardar el perfil de inversor.'))
    } finally {
      setGuardando(false)
    }
  }

  if (!usuario) {
    return (
      <main className="perfil-screen">
        <p className="auth-feedback auth-feedback--info" role="status">
          {t('Inicia sesión para ver tu perfil.')}
        </p>
      </main>
    )
  }

  const nombreCompleto = `${datos.nombre} ${datos.apellido}`.trim()

  return (
    <main className="perfil-screen">
      <header className="perfil-screen__header">
        <div>
          <p className="screen-kicker">{t('Cuenta')}</p>
          <h1>{t('Mi perfil')}</h1>
          <p className="perfil-screen__subtitle">
            {t('Información de cuenta y respuestas declaradas.')}
          </p>
        </div>
      </header>

      {cargando ? (
        <p className="perfil-screen__loading" role="status">
          {t('Cargando…')}
        </p>
      ) : (
        <>
          {errorCarga && (
            <p className="auth-feedback auth-feedback--error" role="alert">
              {errorCarga}
            </p>
          )}
          {errorCuenta && (
            <p className="auth-feedback auth-feedback--error" role="alert">
              {errorCuenta}
            </p>
          )}

          <section className="perfil-cuenta" aria-labelledby={`${idBase}-cuenta`}>
            <div className="perfil-cuenta__identity">
              <p className="perfil-cuenta__label" id={`${idBase}-cuenta`}>
                {t('Cuenta')}
              </p>
              <h2>{nombreCompleto || t('Nombre no registrado')}</h2>
              <p className="perfil-cuenta__number-label">
                {t('Número de cuenta')}
              </p>
              <p className="perfil-cuenta__number">
                {numeroCuenta ?? t('No disponible')}
              </p>
            </div>
            <dl className="perfil-cuenta__details">
              <div>
                <dt>{t('Correo electrónico')}</dt>
                <dd>{usuario.email || t('No registrada')}</dd>
              </div>
              <div>
                <dt>{t('Contacto (teléfono o WhatsApp)')}</dt>
                <dd>{datos.contacto || t('No registrada')}</dd>
              </div>
              <div>
                <dt>{t('Fecha de nacimiento')}</dt>
                <dd>
                  {datos.fechaNacimiento
                    ? formatearFecha(datos.fechaNacimiento)
                    : t('No registrada')}
                </dd>
              </div>
            </dl>
          </section>

          <section
            className="perfil-inversor"
            aria-labelledby={`${idBase}-inversor`}
          >
            <header className="perfil-inversor__header">
              <div>
                <p className="screen-kicker">{t('Cuestionario')}</p>
                <h2 id={`${idBase}-inversor`}>{t('Perfil educativo')}</h2>
              </div>
              {perfil && !editando && (
                <button
                  type="button"
                  className="auth-button auth-button--ghost"
                  onClick={() => {
                    setRespuestas(perfil)
                    setEditando(true)
                    setGuardado(false)
                  }}
                >
                  {t('Editar respuestas')}
                </button>
              )}
            </header>
            <p className="perfil-inversor__notice">
              {t('Estas respuestas son declaradas, solo tienen fines educativos y no son una recomendación financiera.')}
            </p>
            {guardado && (
              <p className="auth-feedback auth-feedback--info" role="status">
                {t('Perfil guardado.')}
              </p>
            )}

            {perfil && !editando ? (
              <dl className="perfil-inversor__answers">
                {PREGUNTAS.map((pregunta) => {
                  const respuesta = perfil[pregunta.clave]
                  const opcion = pregunta.opciones.find(
                    ([valor]) => valor === respuesta,
                  )
                  return (
                    <div key={pregunta.clave}>
                      <dt>{t(pregunta.pregunta)}</dt>
                      <dd>{opcion ? t(opcion[1]) : t('No registrada')}</dd>
                    </div>
                  )
                })}
              </dl>
            ) : (
              <form className="perfil-inversor__form" noValidate onSubmit={(evento) => void guardar(evento)}>
                {PREGUNTAS.map((pregunta) => (
                  <fieldset
                    className="auth-question"
                    key={pregunta.clave}
                    aria-describedby={`${idBase}-${pregunta.clave}-error`}
                    aria-invalid={Boolean(erroresCampos[pregunta.clave])}
                  >
                    <legend>
                      {t(pregunta.pregunta)}{' '}
                      <span className="campo-obligatorio" aria-hidden="true">
                        *
                      </span>
                    </legend>
                    <div className="auth-question__options">
                      {pregunta.opciones.map(([valor, etiqueta]) => (
                        <label className="auth-question__option" key={valor}>
                          <input
                            type="radio"
                            name={`${idBase}-${pregunta.clave}`}
                            value={valor}
                            required
                            aria-required="true"
                            checked={respuestas[pregunta.clave] === valor}
                            onChange={() => {
                              setRespuestas((actual) => ({
                                ...actual,
                                [pregunta.clave]: valor,
                              }) as Partial<PerfilInversor>)
                              setErroresCampos((actual) => ({
                                ...actual,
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
                <p className="formulario-error-general" role="alert" aria-live="assertive" hidden={!errorGuardado}>
                  {errorGuardado}
                </p>
                <div className="perfil-inversor__actions">
                  <button
                    type="submit"
                    className="boton boton--primario"
                    disabled={guardando}
                  >
                    {guardando ? t('Guardando…') : t('Guardar perfil')}
                  </button>
                  {perfil && (
                    <button
                      type="button"
                      className="auth-button auth-button--ghost"
                      disabled={guardando}
                      onClick={() => {
                        setRespuestas(perfil)
                        setEditando(false)
                        setErroresCampos({})
                        setErrorGuardado(null)
                      }}
                    >
                      {t('Cancelar')}
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>
        </>
      )}
    </main>
  )
}

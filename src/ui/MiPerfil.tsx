import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { cargarPerfil, guardarPerfil } from '../data/perfil'
import { traducirMensaje } from '../i18n'
import { useIdioma } from './contextoIdioma'
import { formatearFecha } from './formato'
import { ErrorCampo } from './ErrorFormulario'

type Props = {
  usuario: User
}

export function MiPerfil({ usuario }: Props) {
  const idBase = useId()
  const { idioma, t } = useIdioma()
  const [abierto, setAbierto] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [nombre, setNombre] = useState('')
  const [apellido, setApellido] = useState('')
  const [contacto, setContacto] = useState('')
  const [fechaNacimiento, setFechaNacimiento] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [erroresCampos, setErroresCampos] = useState<Record<string, string>>({})
  const [guardado, setGuardado] = useState(false)

  async function abrirPerfil(): Promise<void> {
    setAbierto(true)
    setCargando(true)
    setError(null)
    setGuardado(false)
    try {
      const resultado = await cargarPerfil(usuario.id)
      if (!resultado.ok) {
        setError(traducirMensaje(resultado.error, idioma))
        return
      }
      setNombre(resultado.valor?.nombre ?? '')
      setApellido(resultado.valor?.apellido ?? '')
      setContacto(resultado.valor?.contacto ?? '')
      const fechaMetadata = usuario.user_metadata.fecha_nacimiento
      setFechaNacimiento(
        resultado.valor?.fecha_nacimiento ??
          (typeof fechaMetadata === 'string' ? fechaMetadata : ''),
      )
    } catch {
      setError('No se pudo cargar el perfil.')
    } finally {
      setCargando(false)
    }
  }

  async function guardar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault()
    setError(null)
    setErroresCampos({})
    setGuardado(false)
    const errores: Record<string, string> = {}
    if (!nombre.trim()) errores.nombre = t('Este campo es obligatorio.')
    if (!apellido.trim()) errores.apellido = t('Este campo es obligatorio.')
    if (!contacto.trim()) errores.contacto = t('Este campo es obligatorio.')
    if (Object.keys(errores).length > 0) {
      setErroresCampos(errores)
      setError(t('Revisa los campos marcados e inténtalo de nuevo.'))
      return
    }
    setGuardando(true)
    try {
      const resultado = await guardarPerfil(usuario, { nombre, apellido, contacto })
      if (!resultado.ok) {
        setError(traducirMensaje(resultado.error, idioma))
        return
      }
      setGuardado(true)
    } catch {
      setError('No se pudo guardar el perfil.')
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className="auth-button auth-button--ghost"
        onClick={() => void abrirPerfil()}
      >
        {t('Mi perfil')}
      </button>
      {abierto && (
        <div
          className="auth-modal-backdrop"
          role="presentation"
          onClick={() => setAbierto(false)}
        >
          <section
            className="auth-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${idBase}-titulo`}
            onClick={(evento) => evento.stopPropagation()}
          >
            <header className="auth-modal__header">
              <div>
                <p className="screen-kicker">{t('Cuenta')}</p>
                <h2 id={`${idBase}-titulo`}>{t('Mi perfil')}</h2>
              </div>
              <button
                type="button"
                className="auth-modal__close"
                aria-label={t('Cerrar ventana')}
                onClick={() => setAbierto(false)}
              >
                ×
              </button>
            </header>
            <p className="auth-modal__text">
              {t('Código de usuario:')} <strong>{usuario.id.slice(0, 8)}</strong>
            </p>
            <p className="auth-modal__text">
              {t('Fecha de nacimiento:')}{' '}
              <strong>
                {fechaNacimiento
                  ? formatearFecha(fechaNacimiento)
                  : t('No registrada')}
              </strong>
            </p>
            <form className="auth-form" noValidate onSubmit={(evento) => void guardar(evento)}>
              <label htmlFor={`${idBase}-nombre`}>
                {t('Nombre')} <span className="campo-obligatorio" aria-hidden="true">*</span>
                <input
                  id={`${idBase}-nombre`}
                  autoComplete="given-name"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(erroresCampos.nombre)}
                  aria-describedby={`${idBase}-nombre-error`}
                  value={nombre}
                  disabled={cargando}
                  onChange={(evento) => {
                    setNombre(evento.target.value)
                    setErroresCampos((actuales) => ({ ...actuales, nombre: '' }))
                    setError(null)
                  }}
                />
              </label>
              <ErrorCampo id={`${idBase}-nombre-error`} mensaje={erroresCampos.nombre || null} />
              <label htmlFor={`${idBase}-apellido`}>
                {t('Apellido')} <span className="campo-obligatorio" aria-hidden="true">*</span>
                <input
                  id={`${idBase}-apellido`}
                  autoComplete="family-name"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(erroresCampos.apellido)}
                  aria-describedby={`${idBase}-apellido-error`}
                  value={apellido}
                  disabled={cargando}
                  onChange={(evento) => {
                    setApellido(evento.target.value)
                    setErroresCampos((actuales) => ({ ...actuales, apellido: '' }))
                    setError(null)
                  }}
                />
              </label>
              <ErrorCampo id={`${idBase}-apellido-error`} mensaje={erroresCampos.apellido || null} />
              <label htmlFor={`${idBase}-contacto`}>
                {t('Contacto (teléfono o WhatsApp)')} <span className="campo-obligatorio" aria-hidden="true">*</span>
                <input
                  id={`${idBase}-contacto`}
                  type="tel"
                  autoComplete="tel"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(erroresCampos.contacto)}
                  aria-describedby={`${idBase}-contacto-error`}
                  value={contacto}
                  disabled={cargando}
                  onChange={(evento) => {
                    setContacto(evento.target.value)
                    setErroresCampos((actuales) => ({ ...actuales, contacto: '' }))
                    setError(null)
                  }}
                />
              </label>
              <ErrorCampo id={`${idBase}-contacto-error`} mensaje={erroresCampos.contacto || null} />
              {error !== null && (
                <p className="formulario-error-general" role="alert" aria-live="assertive">
                  {traducirMensaje(error, idioma)}
                </p>
              )}
              {guardado && (
                <p className="auth-feedback auth-feedback--info" role="status">
                  {t('Perfil guardado.')}
                </p>
              )}
              <button
                type="submit"
                className="boton boton--primario auth-form__submit"
                disabled={cargando || guardando}
              >
                {cargando
                  ? t('Cargando…')
                  : guardando
                    ? t('Guardando…')
                    : t('Guardar perfil')}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  )
}

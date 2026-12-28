import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import { cargarPerfil, guardarPerfil } from '../data/perfil'

type Props = {
  usuario: User
}

export function MiPerfil({ usuario }: Props) {
  const idBase = useId()
  const [abierto, setAbierto] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [nombre, setNombre] = useState('')
  const [apellido, setApellido] = useState('')
  const [contacto, setContacto] = useState('')
  const [fechaNacimiento, setFechaNacimiento] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [guardado, setGuardado] = useState(false)

  async function abrirPerfil(): Promise<void> {
    setAbierto(true)
    setCargando(true)
    setError(null)
    setGuardado(false)
    try {
      const resultado = await cargarPerfil(usuario.id)
      if (!resultado.ok) {
        setError(resultado.error)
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
    setGuardado(false)
    setGuardando(true)
    try {
      const resultado = await guardarPerfil(usuario, { nombre, apellido, contacto })
      if (!resultado.ok) {
        setError(resultado.error)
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
        Mi perfil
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
                <p className="screen-kicker">Cuenta</p>
                <h2 id={`${idBase}-titulo`}>Mi perfil</h2>
              </div>
              <button
                type="button"
                className="auth-modal__close"
                aria-label="Cerrar ventana"
                onClick={() => setAbierto(false)}
              >
                ×
              </button>
            </header>
            <p className="auth-modal__text">
              Código de usuario: <strong>{usuario.id.slice(0, 8)}</strong>
            </p>
            <p className="auth-modal__text">
              Fecha de nacimiento:{' '}
              <strong>{fechaNacimiento || 'No registrada'}</strong>
            </p>
            <form className="auth-form" onSubmit={(evento) => void guardar(evento)}>
              <label htmlFor={`${idBase}-nombre`}>
                Nombre
                <input
                  id={`${idBase}-nombre`}
                  autoComplete="given-name"
                  required
                  value={nombre}
                  disabled={cargando}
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
                  disabled={cargando}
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
                  disabled={cargando}
                  onChange={(evento) => setContacto(evento.target.value)}
                />
              </label>
              {error !== null && (
                <p className="auth-feedback auth-feedback--error" role="alert">
                  {error}
                </p>
              )}
              {guardado && (
                <p className="auth-feedback auth-feedback--info" role="status">
                  Perfil guardado.
                </p>
              )}
              <button
                type="submit"
                className="boton boton--primario auth-form__submit"
                disabled={cargando || guardando}
              >
                {cargando ? 'Cargando…' : guardando ? 'Guardando…' : 'Guardar perfil'}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  )
}

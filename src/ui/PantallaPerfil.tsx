import { useEffect, useId, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  asegurarNumeroCuenta,
  leerDatosPerfilInversor,
} from '../data/perfilInversor'
import { cargarPerfil } from '../data/perfil'
import { traducirMensaje } from '../i18n'
import { useAuthApp } from '../data/contextoAuth'
import { useIdioma } from './contextoIdioma'
import { formatearFecha } from './formato'
import './PantallaPerfil.css'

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
  const [datos, setDatos] = useState<DatosBasicos>({
    nombre: '',
    apellido: '',
    contacto: '',
    fechaNacimiento: '',
  })
  const [numeroCuenta, setNumeroCuenta] = useState<string | null>(null)
  const [errorCarga, setErrorCarga] = useState<string | null>(null)
  const [errorCuenta, setErrorCuenta] = useState<string | null>(null)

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
      setDatos(datosMetadata)
      setNumeroCuenta(metadata.numero_cuenta)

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


        </>
      )}
    </main>
  )
}

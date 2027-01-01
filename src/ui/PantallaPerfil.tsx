import { useEffect, useId, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  asegurarNumeroCuenta,
  leerDatosPerfilInversor,
} from '../data/perfilInversor'
import type { PerfilInversorGuardado } from '../data/perfilInversor'
import { cargarPerfil } from '../data/perfil'
import { traducirMensaje } from '../i18n'
import type { ClaveTraduccion } from '../i18n'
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

type RespuestaFormulario = {
  etiqueta: ClaveTraduccion
  respuesta: ClaveTraduccion
}

function textoMetadata(usuario: User, clave: string): string {
  const valor: unknown = usuario.user_metadata[clave]
  return typeof valor === 'string' ? valor : ''
}

function traducirRespuesta<T extends string>(
  respuesta: T,
  etiquetas: Record<T, ClaveTraduccion>,
): ClaveTraduccion {
  return etiquetas[respuesta]
}

function obtenerRespuestasFormulario(
  perfil: PerfilInversorGuardado | null,
): RespuestaFormulario[] {
  if (!perfil) return []

  const respuestas: RespuestaFormulario[] = [
    {
      etiqueta: 'Nivel de experiencia',
      respuesta: traducirRespuesta(perfil.experiencia, {
        ninguna: 'Aún no tengo experiencia',
        'menos-un-ano': 'Menos de 1 año',
        'uno-a-tres': 'De 1 a 3 años',
        'mas-de-tres': 'Más de 3 años',
      }),
    },
    {
      etiqueta: 'Horizonte de inversión',
      respuesta: traducirRespuesta(perfil.horizonte, {
        'menos-de-un-ano': 'Menos de 1 año',
        'uno-a-tres': 'De 1 a 3 años',
        'tres-a-cinco': 'De 3 a 5 años',
        'mas-de-cinco': 'Más de 5 años',
      }),
    },
    {
      etiqueta: 'Objetivo',
      respuesta: traducirRespuesta(perfil.objetivo, {
        aprender: 'Aprender y explorar',
        preservar: 'Preservar capital',
        crecimiento: 'Buscar crecimiento',
        ingresos: 'Generar ingresos',
      }),
    },
    {
      etiqueta: 'Tolerancia al riesgo',
      respuesta: traducirRespuesta(perfil.tolerancia, {
        baja: 'Prefiero poca variación',
        media: 'Acepto variación moderada',
        alta: 'Acepto variación alta',
      }),
    },
    {
      etiqueta: 'Conocimiento financiero',
      respuesta: traducirRespuesta(perfil.conocimiento, {
        ninguno: 'Ninguno',
        basico: 'Básico',
        intermedio: 'Intermedio',
        avanzado: 'Avanzado',
      }),
    },
  ]

  if (perfil.resultadoEsperado) {
    respuestas.push({
      etiqueta: 'Resultado esperado',
      respuesta: traducirRespuesta(perfil.resultadoEsperado, {
        '8': '8%',
        '8-a-15': '8% a 15%',
        '15-a-30': '15% a 30%',
        'mas-de-30': 'Más de 30%',
      }),
    })
  }

  return respuestas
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
  const [perfilInversor, setPerfilInversor] =
    useState<PerfilInversorGuardado | null>(null)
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
      setPerfilInversor(metadata.perfil_inversor)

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
  const respuestasFormulario = obtenerRespuestasFormulario(perfilInversor)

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
            <section
              className="perfil-formulario"
              aria-labelledby={`${idBase}-formulario`}
            >
              <h3 id={`${idBase}-formulario`}>{t('Perfil de inversor')}</h3>
              {respuestasFormulario.length > 0 ? (
                <dl className="perfil-formulario__respuestas">
                  {respuestasFormulario.map(({ etiqueta, respuesta }) => (
                    <div key={etiqueta}>
                      <dt>{t(etiqueta)}</dt>
                      <dd>{t(respuesta)}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p>{t('Sin respuestas')}</p>
              )}
            </section>
          </section>

        </>
      )}
    </main>
  )
}

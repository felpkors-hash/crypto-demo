import type { ClaveTraduccion } from '../i18n'
import { Enlace } from './navegacion'
import { useIdioma } from './contextoIdioma'

const SECCIONES: readonly { titulo: ClaveTraduccion; texto: ClaveTraduccion }[] =
  [
    {
      titulo: 'Datos de la cuenta',
      texto:
        'Al crear una cuenta se guardan el correo electrónico, el nombre, el apellido, el contacto declarado y la fecha de nacimiento. La autenticación la gestiona Supabase Auth; la contraseña no se almacena en esta aplicación.',
    },
    {
      titulo: 'Datos de la simulación',
      texto:
        'La cartera ficticia, las posiciones, el historial, la cartera de seguimiento y los escenarios guardados se asocian a tu cuenta para sincronizarlos entre dispositivos. Los precios y gráficos públicos no requieren cuenta.',
    },
    {
      titulo: 'Datos en el navegador',
      texto:
        'La preferencia de idioma y, cuando no hay sesión o no se ha migrado, la cartera local se guardan en el almacenamiento local del navegador.',
    },
    {
      titulo: 'Finalidad y terceros',
      texto:
        'Estos datos se usan solo para prestar la simulación educativa y sincronizar tu cuenta. La app se aloja en Vercel y usa Supabase para autenticación y base de datos; no vende datos ni envía órdenes a exchanges.',
    },
    {
      titulo: 'Tus opciones',
      texto:
        'Puedes cerrar sesión en cualquier momento. Para ejercer derechos de acceso, corrección o eliminación sobre tus datos, contacta a la persona responsable de esta aplicación. Esta versión no ofrece recuperación de contraseña por correo.',
    },
    {
      titulo: 'Edad mínima',
      texto:
        'El registro está destinado a personas mayores de 18 años, conforme a la validación de la fecha de nacimiento.',
    },
  ]

export function PantallaPrivacidad() {
  const { t } = useIdioma()

  return (
    <main className="app-content legal-page">
      <p className="breadcrumb">
        <Enlace ruta={{ nombre: 'informacion' }} className="text-link">
          ← {t('Volver a información')}
        </Enlace>
      </p>
      <header className="screen-heading">
        <p className="screen-kicker">{t('Información legal')}</p>
        <h1>{t('Política de privacidad')}</h1>
        <p className="screen-description">
          {t(
            'EyesFX es una aplicación educativa de simulación. Esta política describe qué datos guarda la app y con qué finalidad.',
          )}
        </p>
      </header>
      <section className="screen-card legal-page__content">
        {SECCIONES.map((seccion) => (
          <article key={seccion.titulo}>
            <h2>{t(seccion.titulo)}</h2>
            <p>{t(seccion.texto)}</p>
          </article>
        ))}
        <p className="muted">{t('Última actualización: diciembre de 2026.')}</p>
      </section>
      <p className="legal-note">
        {t(
          'Herramienta educativa de simulación y análisis. El saldo y las operaciones son ficticios; las cotizaciones son de mercado. No ofrece predicciones ni promesas y no opera con dinero real ni envía órdenes a exchanges.',
        )}
      </p>
    </main>
  )
}

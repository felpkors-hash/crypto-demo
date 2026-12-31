import type { ClaveTraduccion } from '../i18n'
import { Enlace } from './navegacion'
import { useIdioma } from './contextoIdioma'

const SECCIONES: readonly { titulo: ClaveTraduccion; texto: ClaveTraduccion }[] =
  [
    {
      titulo: 'Naturaleza educativa',
      texto:
        'EyesFX permite practicar con precios de mercado y un saldo ficticio. No es un exchange, intermediario, servicio de custodia ni asesoría financiera, y no ejecuta órdenes reales.',
    },
    {
      titulo: 'Sin dinero real',
      texto:
        'No se realizan depósitos, retiros ni transferencias de dinero real. El saldo y los resultados son simulados.',
    },
    {
      titulo: 'Riesgos y apalancamiento',
      texto:
        'Los escenarios apalancados pueden mostrar la pérdida total del margen aislado en el modelo simplificado de la simulación. Los resultados pasados o hipotéticos no garantizan resultados futuros.',
    },
    {
      titulo: 'Datos de mercado',
      texto:
        'Los precios spot y mark price provienen de datos públicos de Binance y pueden retrasarse, interrumpirse o contener errores. Binance no patrocina ni respalda esta aplicación.',
    },
    {
      titulo: 'Cuenta y uso adecuado',
      texto:
        'Debes tener al menos 18 años y proporcionar datos veraces. No intentes interferir con el servicio, acceder a cuentas ajenas ni usar la app con fines ilícitos.',
    },
    {
      titulo: 'Disponibilidad y cambios',
      texto:
        'El servicio se ofrece tal cual y puede cambiar o interrumpirse. Podemos actualizar estas condiciones o la aplicación; el uso continuado después de un cambio implica aceptarlas.',
    },
    {
      titulo: 'Tratamiento de datos',
      texto:
        'El tratamiento de tus datos personales se describe en la Política de privacidad.',
    },
  ]

export function PantallaTerminos() {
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
        <h1>{t('Términos de uso')}</h1>
        <p className="screen-description">
          {t(
            'Al usar EyesFX aceptas estas condiciones. Si no estás de acuerdo, no uses la aplicación.',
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

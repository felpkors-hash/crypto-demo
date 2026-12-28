import { Enlace } from './navegacion'
import { useIdioma } from './contextoIdioma'

const SECCIONES = [
  {
    titulo: 'Qué es EyesFX',
    texto:
      'Una herramienta educativa para visualizar una cartera de seguimiento y explorar escenarios hipotéticos con precios de mercado. No es un exchange, intermediario ni servicio de asesoría financiera.',
  },
  {
    titulo: 'Propósito',
    texto:
      'Practica la lectura de precios, comprende riesgos y observa resultados hipotéticos con datos de mercado; no predice ni garantiza resultados.',
  },
  {
    titulo: 'Spot',
    texto:
      'En la simulación Spot se representa una compra o venta sin apalancamiento. El saldo, las cantidades y las comisiones se calculan como parte del ejercicio; no se realiza ninguna operación real.',
  },
  {
    titulo: 'Apalancamiento',
    texto:
      'La simulación permite explorar escenarios Long o Short con margen aislado. El mark price puede activar una liquidación simulada. La pérdida máxima que muestra la app se aplica solo dentro del modelo simplificado de esta simulación.',
  },
  {
    titulo: 'Qué significa demo',
    texto:
      'Las cotizaciones vienen del mercado; el saldo, las posiciones y los resultados generados por la simulación son hipotéticos. La cartera de seguimiento muestra datos guardados en la app y no verifica titularidad. No se conectan cuentas ni se envían órdenes a exchanges.',
  },
  {
    titulo: 'Qué datos se guardan',
    texto:
      'La cartera de simulación incluye saldo ficticio, activos Spot, posiciones simuladas e historial; se conserva en el navegador y, al iniciar sesión, se sincroniza con Supabase. Al registrarte, Supabase Auth administra el correo y la contraseña, y el perfil incluye nombre, apellido, contacto y la fecha de nacimiento que declaras. La preferencia de idioma se guarda en el navegador.',
  },
] as const

export function ComoFunciona() {
  const { t } = useIdioma()

  return (
    <main className="app-content how-it-works">
      <header className="screen-heading">
        <p className="screen-kicker">
          {t('EyesFX · Simulación y análisis educativo')}
        </p>
        <h1>{t('Cómo funciona EyesFX')}</h1>
        <p className="screen-description">
          {t(
            'Revisa cómo se calculan las simulaciones, qué datos se guardan y los límites de esta herramienta educativa.',
          )}
        </p>
      </header>
      <section
        className="how-it-works__grid"
        aria-label={t('Información sobre EyesFX')}
      >
        {SECCIONES.map(({ titulo, texto }) => (
          <article className="how-it-works__card" key={titulo}>
            <h2>{t(titulo)}</h2>
            <p>{t(texto)}</p>
          </article>
        ))}
      </section>
      <section
        className="info-legal"
        aria-labelledby="informacion-legal-titulo"
      >
        <div className="screen-card__heading">
          <div>
            <p className="screen-kicker">{t('Información legal')}</p>
            <h2 id="informacion-legal-titulo">{t('Más información')}</h2>
            <p className="screen-description">
              {t(
                'Consulta las condiciones de uso y el tratamiento de tus datos.',
              )}
            </p>
          </div>
        </div>
        <div className="info-legal__links">
          <Enlace
            ruta={{ nombre: 'privacidad' }}
            className="info-legal__card"
          >
            <strong>{t('Política de privacidad')}</strong>
            <span>
              {t(
                'El tratamiento de tus datos personales se describe en la Política de privacidad.',
              )}
            </span>
          </Enlace>
          <Enlace
            ruta={{ nombre: 'terminos' }}
            className="info-legal__card"
          >
            <strong>{t('Términos de uso')}</strong>
            <span>
              {t(
                'Al usar EyesFX aceptas estas condiciones. Si no estás de acuerdo, no uses la aplicación.',
              )}
            </span>
          </Enlace>
        </div>
      </section>
    </main>
  )
}

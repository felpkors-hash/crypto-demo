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
        <h1>{t('Cómo funciona')}</h1>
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
    </main>
  )
}

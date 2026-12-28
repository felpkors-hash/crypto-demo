import { useIdioma } from './contextoIdioma'

const SECCIONES = [
  {
    titulo: 'Qué es EyesFX',
    texto:
      'Una herramienta educativa para simular y analizar mercados. No es un exchange ni un servicio de asesoría.',
  },
  {
    titulo: 'Propósito',
    texto:
      'Practica la lectura de precios, comprende riesgos y observa resultados hipotéticos con datos de mercado; no predice ni garantiza resultados.',
  },
  {
    titulo: 'Spot',
    texto:
      'Compra y venta sin apalancamiento: el importe simulado compra una cantidad del activo y las comisiones se reflejan en saldo y resultado.',
  },
  {
    titulo: 'Apalancamiento',
    texto:
      'Abre posiciones Long o Short con margen aislado. El mark price puede liquidar la posición; podrías perder el margen aislado y la comisión de apertura.',
  },
  {
    titulo: 'Qué significa demo',
    texto:
      'Las cotizaciones vienen del mercado, pero el saldo, las operaciones y sus resultados son simulados. No se conectan cuentas ni se envían órdenes a exchanges.',
  },
  {
    titulo: 'Qué datos se guardan',
    texto:
      'La cartera incluye saldo, activos Spot, posiciones e historial; se conserva en el navegador y, al iniciar sesión, se sincroniza con Supabase. Al registrarte, Supabase Auth administra el correo y la contraseña, y el perfil incluye nombre, apellido, contacto y fecha de nacimiento. La preferencia de idioma se guarda en el navegador.',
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

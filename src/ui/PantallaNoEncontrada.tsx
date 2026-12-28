import { Enlace } from './navegacion'
import { useIdioma } from './contextoIdioma'

export function PantallaNoEncontrada() {
  const { t } = useIdioma()

  return (
    <main className="app-content">
      <section
        className="screen-card acceso-requerido__card"
        aria-labelledby="no-encontrada-titulo"
      >
        <p className="screen-kicker">404</p>
        <h1 id="no-encontrada-titulo">{t('Página no encontrada')}</h1>
        <p>{t('La dirección que buscas no existe o cambió de lugar.')}</p>
        <div className="acceso-requerido__actions">
          <Enlace
            ruta={{ nombre: 'mercados' }}
            className="boton boton--primario"
          >
            {t('Volver a mercados')}
          </Enlace>
        </div>
      </section>
    </main>
  )
}

import { Enlace } from './navegacion'
import { solicitarAcceso } from './solicitarAcceso'
import { useIdioma } from './contextoIdioma'

export function AccesoRequerido() {
  const { t } = useIdioma()

  return (
    <main className="app-content acceso-requerido">
      <section
        className="screen-card acceso-requerido__card"
        aria-labelledby="acceso-requerido-titulo"
      >
        <p className="screen-kicker">{t('Cartera privada de simulación')}</p>
        <h1 id="acceso-requerido-titulo">
          {t('Inicia sesión para ver tu cartera')}
        </h1>
        <p>
          {t(
            'Tu cartera, seguimiento y actividad son privados. Crea una cuenta gratuita o inicia sesión para practicar con saldo ficticio.',
          )}
        </p>
        <p className="muted">
          {t('Los precios y gráficos de mercado siguen disponibles sin cuenta.')}
        </p>
        <div className="acceso-requerido__actions">
          <button
            type="button"
            className="boton boton--primario"
            onClick={() => solicitarAcceso('entrar')}
          >
            {t('Iniciar sesión')}
          </button>
          <button
            type="button"
            className="boton boton--secundario"
            onClick={() => solicitarAcceso('registro')}
          >
            {t('Crear cuenta')}
          </button>
          <Enlace
            ruta={{ nombre: 'mercados' }}
            className="boton boton--secundario"
          >
            {t('Ver mercados')}
          </Enlace>
        </div>
      </section>
    </main>
  )
}

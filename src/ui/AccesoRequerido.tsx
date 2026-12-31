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
        <h1 id="acceso-requerido-titulo">
          {t('Ingresa a tu cartera privada')}
        </h1>
        <p>{t('Inicia sesión para ver o seguir tu cartera')}</p>
        <p>
          {t(
            'Tu cartera, seguimiento y actividad son privados. Crea una cuenta gratuita para acceder',
          )}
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
            {t('Registrarse')}
          </button>
        </div>
      </section>
    </main>
  )
}

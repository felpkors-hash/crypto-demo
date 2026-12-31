import { solicitarAcceso } from './solicitarAcceso'
import { useIdioma } from './contextoIdioma'

export function AccesoRequerido({
  paraPerfil = false,
}: {
  paraPerfil?: boolean
}) {
  const { t } = useIdioma()

  return (
    <main className="app-content acceso-requerido">
      <section
        className="screen-card acceso-requerido__card"
        aria-labelledby="acceso-requerido-titulo"
      >
        <h1 id="acceso-requerido-titulo">
          {t(paraPerfil ? 'Perfil privado' : 'Ingresa a tu cartera privada')}
        </h1>
        <p>
          {t(
            paraPerfil
              ? 'Inicia sesión para ver tu perfil.'
              : 'Inicia sesión para ver o seguir tu cartera',
          )}
        </p>
        <p>
          {t(
            paraPerfil
              ? 'Los datos de tu perfil solo están disponibles al iniciar sesión.'
              : 'Tu cartera, seguimiento y actividad son privados. Crea una cuenta gratuita para acceder',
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

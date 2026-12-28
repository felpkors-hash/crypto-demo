import { useCarteraApp } from '../data/contextoCartera'
import { traducirMensaje } from '../i18n'
import './Acceso.css'
import { useIdioma } from './contextoIdioma'

export function AvisoSincronizacion() {
  const { idioma, t } = useIdioma()
  const {
    auth,
    cargandoCartera,
    resultadoIncierto,
    avisoSincronizacion,
    limpiarAvisoSincronizacion,
    recargarCartera,
  } = useCarteraApp()

  if (avisoSincronizacion !== null) {
    return (
      <div className="sync-banner sync-banner--alert" role="alert">
        <p>{traducirMensaje(avisoSincronizacion, idioma)}</p>
        <div className="sync-banner__actions">
          {auth.usuario && (
            <button
              type="button"
              className="auth-button auth-button--ghost"
              onClick={() => void recargarCartera()}
            >
              {t('Reintentar')}
            </button>
          )}
          {!resultadoIncierto && (
            <button
              type="button"
              className="auth-button auth-button--ghost"
              onClick={limpiarAvisoSincronizacion}
            >
              {t('Cerrar')}
            </button>
          )}
        </div>
      </div>
    )
  }

  if (auth.configurado && auth.usuario && cargandoCartera) {
    return (
      <div className="sync-banner" role="status">
        <p>{t('Cargando tu cartera desde la nube…')}</p>
      </div>
    )
  }

  if (auth.configurado && !auth.cargando && !auth.usuario) {
    return (
      <div className="sync-banner" role="status">
        <p>
          {t(
            'Inicia sesión para guardar y sincronizar tu cartera ficticia entre dispositivos.',
          )}
        </p>
      </div>
    )
  }

  return null
}

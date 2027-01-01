import { useAuthOpcional } from '../data/contextoAuth'
import { useCarteraOpcional } from '../data/contextoCartera'
import { traducirMensaje } from '../i18n'
import './Acceso.css'
import { useIdioma } from './contextoIdioma'

export function AvisoSincronizacion() {
  const { idioma, t } = useIdioma()
  const auth = useAuthOpcional()
  const cartera = useCarteraOpcional()

  if (cartera === null) {
    return null
  }

  const {
    cargandoCartera,
    resultadoIncierto,
    avisoSincronizacion,
    limpiarAvisoSincronizacion,
    recargarCartera,
    avisoCatchUp,
    catchUpEjecutando,
    reintentarCatchUp,
  } = cartera

  if (avisoCatchUp) {
    return (
      <div className="sync-banner sync-banner--alert" role="alert">
        <p>
          {t(
            'No se pudieron comprobar las liquidaciones históricas. Las nuevas operaciones apalancadas están bloqueadas hasta completar la comprobación. Los cierres y las liquidaciones en vivo también están detenidos.',
          )}
        </p>
        <div className="sync-banner__actions">
          <button
            type="button"
            className="auth-button auth-button--ghost"
            onClick={reintentarCatchUp}
            disabled={catchUpEjecutando}
          >
            {t('Reintentar')}
          </button>
        </div>
      </div>
    )
  }

  if (avisoSincronizacion !== null) {
    return (
      <div className="sync-banner sync-banner--alert" role="alert">
        <p>{traducirMensaje(avisoSincronizacion, idioma)}</p>
        <div className="sync-banner__actions">
          {auth?.usuario && (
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

  if (cargandoCartera) {
    return (
      <div className="sync-banner" role="status">
        <p>{t('Cargando tu cartera desde la nube…')}</p>
      </div>
    )
  }

  return null
}

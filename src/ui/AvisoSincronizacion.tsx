import { useCarteraApp } from '../data/contextoCartera'
import './Acceso.css'

export function AvisoSincronizacion() {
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
        <p>{avisoSincronizacion}</p>
        <div className="sync-banner__actions">
          {auth.usuario && (
            <button
              type="button"
              className="auth-button auth-button--ghost"
              onClick={() => void recargarCartera()}
            >
              Reintentar
            </button>
          )}
          {!resultadoIncierto && (
            <button
              type="button"
              className="auth-button auth-button--ghost"
              onClick={limpiarAvisoSincronizacion}
            >
              Cerrar
            </button>
          )}
        </div>
      </div>
    )
  }

  if (auth.configurado && auth.usuario && cargandoCartera) {
    return (
      <div className="sync-banner" role="status">
        <p>Cargando tu cartera desde la nube…</p>
      </div>
    )
  }

  if (auth.configurado && !auth.cargando && !auth.usuario) {
    return (
      <div className="sync-banner" role="status">
        <p>
          Inicia sesión para guardar y sincronizar tu cartera ficticia entre
          dispositivos.
        </p>
      </div>
    )
  }

  return null
}

import { useId } from 'react'
import { useCarteraApp } from '../data/contextoCartera'
import { formatearUsdt } from './formato'
import { useIdioma } from './contextoIdioma'
import './Acceso.css'

export function DialogoMigracion() {
  const idBase = useId()
  const { t } = useIdioma()
  const {
    migracionPendiente,
    guardando,
    confirmarSubirLocal,
    confirmarEmpezarNueva,
  } = useCarteraApp()

  if (!migracionPendiente) {
    return null
  }

  const totalOperaciones =
    migracionPendiente.operaciones.length +
    migracionPendiente.operacionesApalancadas.length

  return (
    <div className="auth-modal-backdrop" role="presentation">
      <div
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${idBase}-titulo`}
      >
        <header className="auth-modal__header">
          <div>
            <p className="screen-kicker">{t('Primer inicio de sesión')}</p>
            <h2 id={`${idBase}-titulo`}>{t('¿Subir tu cartera local?')}</h2>
          </div>
        </header>

        <p className="auth-modal__text">
          {t(
            'Todavía no tienes una cartera guardada en la nube, pero encontramos datos locales en este dispositivo. Elige qué quieres hacer antes de continuar:',
          )}
        </p>

        <dl className="migration-summary">
          <div>
            <dt>{t('Saldo disponible')}</dt>
            <dd>{formatearUsdt(migracionPendiente.cartera.saldo)} USDT</dd>
          </div>
          <div>
            <dt>{t('Activos Spot')}</dt>
            <dd>{migracionPendiente.cartera.activos.length}</dd>
          </div>
          <div>
            <dt>{t('Posiciones abiertas')}</dt>
            <dd>{migracionPendiente.posiciones.length}</dd>
          </div>
          <div>
            <dt>{t('Movimientos')}</dt>
            <dd>{totalOperaciones}</dd>
          </div>
        </dl>

        <div className="migration-actions">
          <button
            type="button"
            className="boton boton--primario"
            disabled={guardando}
            onClick={() => void confirmarSubirLocal()}
          >
            {guardando ? t('Guardando…') : t('Subir mi cartera local')}
          </button>
          <button
            type="button"
            className="boton boton--secundario"
            disabled={guardando}
            onClick={() => void confirmarEmpezarNueva()}
          >
            {t('Empezar con una cartera nueva')}
          </button>
        </div>
      </div>
    </div>
  )
}

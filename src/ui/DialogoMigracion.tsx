import { useId } from 'react'
import { useCarteraOpcional } from '../data/contextoCartera'
import { formatearUsdt } from './formato'
import { useIdioma } from './contextoIdioma'
import './Acceso.css'

export function DialogoMigracion() {
  const idBase = useId()
  const { t } = useIdioma()
  const cartera = useCarteraOpcional()

  if (cartera === null || cartera.migracionPendiente === null) {
    return null
  }

  const {
    migracionPendiente,
    guardando,
    confirmarSubirLocal,
    confirmarEmpezarNueva,
  } = cartera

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
            'Encontramos una cartera guardada en este navegador. Elige si quieres subirla a tu cuenta o empezar con una cartera nueva en la nube.',
          )}
        </p>

        <dl className="migration-summary">
          <div>
            <dt>{t('Saldo')}</dt>
            <dd>{formatearUsdt(migracionPendiente.cartera.saldo)} USDT</dd>
          </div>
          <div>
            <dt>{t('Operaciones registradas')}</dt>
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
